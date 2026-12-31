package com.jeremylaby.airmouse.hid.bluetooth

import android.annotation.SuppressLint
import android.bluetooth.BluetoothHidDevice
import android.bluetooth.BluetoothHidDeviceAppSdpSettings
import android.os.Build
import androidx.annotation.RequiresApi
import com.jeremylaby.airmouse.hid.errors.BluetoothOffException
import com.jeremylaby.airmouse.hid.errors.HidErrors
import com.jeremylaby.airmouse.hid.errors.HidInternalException
import com.jeremylaby.airmouse.hid.errors.HidRegistrationException
import com.jeremylaby.airmouse.hid.errors.HidStoppedException
import com.jeremylaby.airmouse.hid.errors.HidUnavailableException
import com.jeremylaby.airmouse.hid.remote.HidHost
import com.jeremylaby.airmouse.hid.transport.HidTransportListener
import com.jeremylaby.airmouse.hid.transport.LinkState
import expo.modules.kotlin.exception.CodedException
import java.util.concurrent.Executor
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Deferred
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull

private const val REGISTER_TIMEOUT_MS = 2_000L
private const val REGISTER_ATTEMPTS = 3

// Android cleans up the previous registration in the background and drops one made too early.
private const val SETTLE_MS = 500L

// Keeps the phone registered as a HID device. Android ends the registration when the app leaves
// the foreground or Bluetooth is turned off, so it is renewed when they are back.
// Everything runs on the scope's single-threaded dispatcher.
@RequiresApi(Build.VERSION_CODES.P)
@SuppressLint("MissingPermission")
internal class HidRegistration(
  private val bluetooth: PhoneBluetooth,
  private val scope: CoroutineScope,
  private val descriptor: ByteArray,
  private val listener: HidTransportListener,
) {
  private var proxy: HidProfileProxy? = null
  private var callback: HidDeviceCallback? = null
  private var registering: Deferred<Unit>? = null
  private var powerWatch: Job? = null
  private var isForeground = true
  private var isRegistered = false

  // Through the scope, so an error in a callback reaches its exception handler instead of crashing
  private val callbackExecutor = Executor { scope.launch { it.run() } }

  var isStarted = false
    private set

  // null when not registered
  val hidDevice: BluetoothHidDevice? get() = proxy?.current.takeIf { isRegistered }

  suspend fun start() {
    isStarted = true
    watchPower()
    try {
      register().await()
    } catch (e: CodedException) {
      stop()
      throw e
    } catch (e: CancellationException) {
      if (currentCoroutineContext().isActive) throw HidStoppedException() // stop() cancelled it
      // The caller was cancelled, e.g. the module is torn down. Nobody waits for the result anymore.
      stop()
      throw e
    }
  }

  fun stop() {
    isStarted = false
    powerWatch?.cancel()
    registering?.cancel()
    callback?.retire()
    callback = null
    proxy?.current?.unregisterApp()
    proxy?.close()
    proxy = null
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
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      val error = codedError(e)
      listener.onUnregistered()
      listener.onFailed(error)
      throw error
    }
  }

  private fun codedError(error: Exception): CodedException {
    // Turning Bluetooth off during an attempt makes it fail in other ways
    if (!bluetooth.isOn) return BluetoothOffException()
    if (error is CodedException) return error
    HidErrors.log("Registering failed", error)
    return HidInternalException(error)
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
    val newCallback = HidDeviceCallback(hid, ::onStatusChange, ::onLinkChange, listener::currentReport)
    callback?.retire()
    callback = newCallback
    return hid.registerApp(settings, null, null, callbackExecutor, newCallback) &&
      withTimeoutOrNull(REGISTER_TIMEOUT_MS) { newCallback.confirmation.await() } == true
  }

  private suspend fun awaitProxy(): BluetoothHidDevice {
    val requested = proxy ?: requestProxy()
    return requested.await() ?: throw HidUnavailableException()
  }

  private fun requestProxy(): HidProfileProxy {
    val newProxy = HidProfileProxy(bluetooth, scope, ::onProxyConnected, ::setUnregistered)
    if (!newProxy.request()) throw HidUnavailableException()
    proxy = newProxy
    return newProxy
  }

  // Also called when Bluetooth is turned on again
  private fun onProxyConnected() {
    setUnregistered()
    renew()
  }

  private fun onStatusChange(registered: Boolean) {
    if (registered) {
      setRegistered()
    } else {
      setUnregistered()
      renew()
    }
  }

  private fun onLinkChange(host: HidHost, state: LinkState) {
    if (isRegistered) listener.onLinkChanged(host, state)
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
}
