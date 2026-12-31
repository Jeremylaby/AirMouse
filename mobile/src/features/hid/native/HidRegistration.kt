package com.jeremylaby.airmouse.hid

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothHidDevice
import android.bluetooth.BluetoothHidDeviceAppSdpSettings
import android.bluetooth.BluetoothProfile
import android.os.Build
import androidx.annotation.RequiresApi
import expo.modules.kotlin.exception.CodedException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Deferred
import kotlinx.coroutines.Job
import kotlinx.coroutines.asExecutor
import kotlinx.coroutines.async
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.delay
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull

private const val PROXY_TIMEOUT_MS = 3_000L
private const val REGISTER_TIMEOUT_MS = 2_000L
private const val REGISTER_ATTEMPTS = 3

// Android cleans up the previous registration in the background and drops one made too early.
private const val SETTLE_MS = 500L

// Keeps the phone registered as a HID device. Android ends the registration when the app leaves
// the foreground or Bluetooth is turned off, so it is renewed when they are back.
// Everything runs on the given single-threaded dispatcher.
@RequiresApi(Build.VERSION_CODES.P)
@SuppressLint("MissingPermission")
internal class HidRegistration(
  private val bluetooth: PhoneBluetooth,
  private val scope: CoroutineScope,
  private val dispatcher: CoroutineDispatcher,
  private val descriptor: ByteArray,
  private val listener: Listener,
) {
  interface Listener {
    fun onRegistered()

    // Also called when an attempt to register fails
    fun onUnregistered()

    // Registering failed or Bluetooth was turned off
    fun onFailed(error: CodedException)

    fun onLinkChanged(device: BluetoothDevice, state: Int)

    // null when the host must not get this report
    fun currentReport(device: BluetoothDevice, id: Int): HidReport?
  }

  private val proxy = MutableStateFlow<BluetoothHidDevice?>(null)
  private var proxyListener: ProxyListener? = null
  private var callback: Callback? = null
  private var registering: Deferred<Unit>? = null
  private var powerWatch: Job? = null
  private var isForeground = true
  private var isRegistered = false

  var isStarted = false
    private set

  // null when not registered
  val hidDevice: BluetoothHidDevice? get() = proxy.value.takeIf { isRegistered }

  suspend fun start() {
    isStarted = true
    watchPower()
    try {
      register().await()
    } catch (e: CodedException) {
      stop()
      throw e
    } catch (_: CancellationException) {
      // stop() cancelled the registration. A cancelled caller is rethrown as is.
      currentCoroutineContext().ensureActive()
      throw HidStoppedException()
    }
  }

  fun stop() {
    isStarted = false
    powerWatch?.cancel()
    registering?.cancel()
    callback = null
    proxy.value?.let {
      it.unregisterApp()
      bluetooth.closeProxy(BluetoothProfile.HID_DEVICE, it)
    }
    proxy.value = null
    proxyListener = null
    setUnregistered()
  }

  fun onForeground() {
    isForeground = true
    renew()
  }

  fun onBackground() {
    isForeground = false
  }

  // Before Android 14 neither the proxy nor the callback reliably reports Bluetooth going off.
  private fun watchPower() {
    if (powerWatch?.isActive == true) return
    powerWatch = scope.launch {
      bluetooth.powerChanges().collect { isOn -> if (isOn) renew() else onBluetoothOff() }
    }
  }

  private fun onBluetoothOff() {
    setUnregistered()
    listener.onFailed(BluetoothOffException())
  }

  // Does nothing when already registered
  fun renew() {
    if (isStarted && isForeground) register()
  }

  private fun register(): Deferred<Unit> =
    registering?.takeIf { it.isActive }
      ?: scope.async { registerOrReport() }.also { registering = it }

  private suspend fun registerOrReport() {
    try {
      registerWithRetries()
    } catch (e: CodedException) {
      // Turning Bluetooth off during an attempt makes it fail in other ways
      val error = if (bluetooth.isOn) e else BluetoothOffException()
      listener.onUnregistered()
      listener.onFailed(error)
      throw error
    }
  }

  private suspend fun registerWithRetries() {
    if (isRegistered) return
    bluetooth.requireReady()
    val hid = awaitProxy()
    repeat(REGISTER_ATTEMPTS) {
      delay(SETTLE_MS)
      if (tryRegister(hid)) return
      hid.unregisterApp()
      setUnregistered()
    }
    throw HidRegistrationException()
  }

  private suspend fun tryRegister(hid: BluetoothHidDevice): Boolean {
    val settings = BluetoothHidDeviceAppSdpSettings(
      "AirMouse",
      "Phone as a mouse and keyboard",
      "AirMouse",
      BluetoothHidDevice.SUBCLASS1_COMBO,
      descriptor,
    )
    val newCallback = Callback(hid)
    callback = newCallback
    return hid.registerApp(settings, null, null, dispatcher.asExecutor(), newCallback) &&
      withTimeoutOrNull(REGISTER_TIMEOUT_MS) { newCallback.confirmation.await() } == true
  }

  private suspend fun awaitProxy(): BluetoothHidDevice {
    if (proxyListener == null) {
      val newListener = ProxyListener()
      if (!bluetooth.requestProxy(BluetoothProfile.HID_DEVICE, newListener)) {
        throw HidUnavailableException()
      }
      proxyListener = newListener
    }
    return withTimeoutOrNull(PROXY_TIMEOUT_MS) { proxy.filterNotNull().first() }
      ?: throw HidUnavailableException()
  }

  private fun setRegistered() {
    isRegistered = true
    listener.onRegistered()
  }

  private fun setUnregistered() {
    if (!isRegistered) return
    isRegistered = false
    listener.onUnregistered()
  }

  // Called on the main thread
  private inner class ProxyListener : BluetoothProfile.ServiceListener {
    override fun onServiceConnected(profile: Int, connected: BluetoothProfile) {
      scope.launch {
        if (proxyListener !== this@ProxyListener) {
          bluetooth.closeProxy(profile, connected)
          return@launch
        }
        // Also called when Bluetooth is turned on again
        setUnregistered()
        proxy.value = connected as BluetoothHidDevice
        renew()
      }
    }

    override fun onServiceDisconnected(profile: Int) {
      scope.launch {
        if (proxyListener !== this@ProxyListener) return@launch
        proxy.value = null
        setUnregistered()
      }
    }
  }

  private inner class Callback(private val hid: BluetoothHidDevice) : BluetoothHidDevice.Callback() {
    val confirmation = CompletableDeferred<Boolean>()

    private val isCurrent get() = callback === this

    override fun onAppStatusChanged(pluggedDevice: BluetoothDevice?, registered: Boolean) {
      if (!isCurrent) return
      if (registered) {
        setRegistered()
      } else {
        setUnregistered()
        renew()
      }
      confirmation.complete(registered)
    }

    override fun onConnectionStateChanged(device: BluetoothDevice, state: Int) {
      if (isCurrent && isRegistered) listener.onLinkChanged(device, state)
    }

    override fun onGetReport(device: BluetoothDevice, type: Byte, id: Byte, bufferSize: Int) {
      if (!isCurrent) return
      val report = listener.currentReport(device, id.toInt())
      if (type == BluetoothHidDevice.REPORT_TYPE_INPUT && report != null) {
        hid.replyReport(device, type, id, report.data)
      } else {
        hid.reportError(device, BluetoothHidDevice.ERROR_RSP_UNSUPPORTED_REQ)
      }
    }
  }
}
