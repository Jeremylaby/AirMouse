package com.jeremylaby.airmouse.hid

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothProfile
import android.os.Build
import androidx.annotation.RequiresApi
import expo.modules.kotlin.exception.CodedException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

private const val CONNECT_TIMEOUT_MS = 15_000L
private const val KEY_RELEASE_REPEAT_MS = 75L

// The phone as a mouse + keyboard. Sends reports only to the host the user picked.
// Public methods may be called from any thread; the work runs in order on one dispatcher.
@RequiresApi(Build.VERSION_CODES.P)
@SuppressLint("MissingPermission")
internal class HidComboDevice(
  private val bluetooth: PhoneBluetooth,
  listener: Listener,
) : HidRegistration.Listener {
  interface Listener {
    fun onConnectionChange(connection: HidConnection)

    fun onHostsChange()

    // null when registered
    fun onRegistrationChange(errorCode: String?)
  }

  // Android's link to a host, picked by the user or not. There is at most one.
  private data class Link(val device: BluetoothDevice, val state: Int)

  private val dispatcher = Dispatchers.IO.limitedParallelism(1)
  private val scope = CoroutineScope(SupervisorJob() + dispatcher)
  private val mouse = HidMouse()
  private val keyboard = HidKeyboard()
  private val registration =
    HidRegistration(bluetooth, scope, dispatcher, HidKeyboard.DESCRIPTOR + HidMouse.DESCRIPTOR, this)

  private var listener: Listener? = listener
  private var pickedHost: BluetoothDevice? = null
  private var link: Link? = null
  private var pairingWindow: Job? = null
  private var connectTimeout: Job? = null
  private var keyReleaseRepeat: Job? = null
  private var hostsWatch: Job? = null

  @Volatile
  var connection: HidConnection = HidConnection.Disconnected
    private set

  suspend fun start() = withContext(dispatcher) {
    watchHosts()
    try {
      registration.start()
    } catch (e: CodedException) {
      // A failed start leaves the registration stopped, so the watch stops too
      hostsWatch?.cancel()
      throw e
    }
  }

  fun stop() {
    scope.launch { shutDown() }
  }

  fun destroy() {
    scope.launch {
      listener = null
      shutDown()
      scope.cancel()
    }
  }

  fun onForeground() {
    scope.launch { registration.onForeground() }
  }

  fun onBackground() {
    scope.launch {
      releaseButtons()
      registration.onBackground()
    }
  }

  fun bondedHosts(): List<HidHost> = bluetooth.bondedHosts().map { it.toHost() }

  fun openPairing(seconds: Int) {
    scope.launch {
      dropHost()
      pairingWindow = scope.launch { delay(seconds * 1000L) }
    }
  }

  fun connect(address: String) {
    scope.launch {
      val host = bluetooth.bondedDevice(address) ?: return@launch
      closePairing()
      if (host != pickedHost) releaseButtons()
      pickedHost = host
      connectToPicked()
    }
  }

  fun disconnect() {
    scope.launch { dropHost() }
  }

  fun sendMouse(command: MouseCommand) {
    scope.launch { if (isConnected()) mouse.reportsFor(command).forEach(::send) }
  }

  fun sendKeys(keys: KeyCombo) {
    scope.launch {
      if (!isConnected()) return@launch
      keyboard.reportsFor(keys).forEach(::send)
      repeatKeyRelease()
    }
  }

  override fun onRegistered() {
    listener?.onRegistrationChange(null)
    connectToPicked()
  }

  override fun onUnregistered() {
    link = null
    setConnection(HidConnection.Disconnected)
  }

  override fun onFailed(error: CodedException) {
    listener?.onRegistrationChange(error.code)
  }

  override fun onLinkChanged(device: BluetoothDevice, state: Int) {
    val wasClosing = link?.state == BluetoothProfile.STATE_DISCONNECTING
    link = Link(device, state).takeIf { state != BluetoothProfile.STATE_DISCONNECTED }
    if (state == BluetoothProfile.STATE_CONNECTED) pickIfPairing(device)

    val isConnecting = connection is HidConnection.Connecting
    when {
      state == BluetoothProfile.STATE_CONNECTED && device == pickedHost ->
        setConnection(HidConnection.Connected(device.toHost()))
      // The previous link was in the way
      isConnecting && (wasClosing || device != pickedHost) -> openLink()
      state == BluetoothProfile.STATE_DISCONNECTED -> setConnection(HidConnection.Disconnected)
    }
  }

  override fun currentReport(device: BluetoothDevice, id: Int): HidReport? {
    if (device != pickedHost) return null
    return listOf(mouse.currentReport(), keyboard.currentReport()).find { it.id == id }
  }

  // Android silently drops reports when the link is congested, and a host that missed the release
  // would repeat the key. Each combo is sent whole, so this can never cut a newer one short.
  private fun repeatKeyRelease() {
    keyReleaseRepeat?.cancel()
    keyReleaseRepeat = scope.launch {
      delay(KEY_RELEASE_REPEAT_MS)
      if (isConnected()) send(keyboard.currentReport())
    }
  }

  private fun watchHosts() {
    if (hostsWatch?.isActive == true) return
    hostsWatch = scope.launch {
      bluetooth.bondChanges().collect { listener?.onHostsChange() }
    }
  }

  private fun shutDown() {
    hostsWatch?.cancel()
    dropHost()
    registration.stop()
  }

  private fun dropHost() {
    closePairing()
    releaseButtons()
    pickedHost = null
    closeLink()
    setConnection(HidConnection.Disconnected)
  }

  private fun pickIfPairing(device: BluetoothDevice) {
    if (pairingWindow?.isActive != true || device.bondState == BluetoothDevice.BOND_NONE) return
    closePairing()
    pickedHost = device
  }

  private fun closePairing() {
    pairingWindow?.cancel()
  }

  private fun connectToPicked() {
    val host = pickedHost ?: return
    if (!registration.isStarted) return
    if (link == Link(host, BluetoothProfile.STATE_CONNECTED)) {
      setConnection(HidConnection.Connected(host.toHost()))
      return
    }
    setConnection(HidConnection.Connecting(host.toHost()))
    connectTimeout = scope.launch {
      delay(CONNECT_TIMEOUT_MS)
      closeLink()
      link = null
      setConnection(HidConnection.Disconnected)
    }
    openLink()
  }

  // Android ignores a connect while another link is open, so that one is closed first
  // and onLinkChanged comes back here.
  private fun openLink() {
    val host = pickedHost ?: return
    val hid = registration.hidDevice
    if (hid == null) {
      // onRegistered, onUnregistered or the connect timeout follows
      registration.renew()
      return
    }
    if (link != null) {
      if (link?.device != host) closeLink()
      return
    }
    if (hid.connect(host)) {
      link = Link(host, BluetoothProfile.STATE_CONNECTING)
    } else {
      setConnection(HidConnection.Disconnected)
    }
  }

  private fun closeLink() {
    val device = link?.device ?: return
    registration.hidDevice?.disconnect(device)
    link = Link(device, BluetoothProfile.STATE_DISCONNECTING)
  }

  private fun setConnection(next: HidConnection) {
    if (next !is HidConnection.Connected) mouse.releaseAll()
    connectTimeout?.cancel()
    if (next == connection) return
    connection = next
    listener?.onConnectionChange(next)
  }

  private fun isConnected() = connection is HidConnection.Connected

  private fun releaseButtons() {
    if (isConnected() && mouse.hasHeldButtons) send(mouse.releaseAll())
  }

  private fun send(report: HidReport) {
    registration.hidDevice?.sendReport(pickedHost, report.id, report.data)
  }
}

@SuppressLint("MissingPermission")
private fun BluetoothDevice.toHost() = HidHost(address, name ?: address)
