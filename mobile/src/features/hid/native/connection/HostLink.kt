package com.jeremylaby.airmouse.hid.connection

import android.annotation.SuppressLint
import android.os.Build
import androidx.annotation.RequiresApi
import com.jeremylaby.airmouse.hid.bluetooth.HidRegistration
import com.jeremylaby.airmouse.hid.bluetooth.PhoneBluetooth
import com.jeremylaby.airmouse.hid.errors.HidErrors
import com.jeremylaby.airmouse.hid.remote.HidHost
import com.jeremylaby.airmouse.hid.transport.LinkState
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private const val CONNECT_TIMEOUT_MS = 15_000L

// The host the user picked and Android's link to it. Opens and closes the link until it reaches
// the picked host, and gives up after a timeout.
// Not thread-safe: call it only on the scope's single-threaded dispatcher.
@RequiresApi(Build.VERSION_CODES.P)
@SuppressLint("MissingPermission")
internal class HostLink(
  private val registration: HidRegistration,
  private val bluetooth: PhoneBluetooth,
  private val scope: CoroutineScope,
  // Called synchronously, so the reaction runs before any command queued on the dispatcher
  private val onConnectionChange: (HidConnection) -> Unit,
) {
  private var pickedHost: HidHost? = null
  private var link: ChannelLink? = null
  private var connectTimeout: Job? = null

  // Read from any thread
  @Volatile
  var connection: HidConnection = HidConnection.Disconnected()
    private set

  // null when not connected
  val connectedHost: HidHost? get() = pickedHost.takeIf { connection is HidConnection.Connected }

  fun isPicked(host: HidHost) = host.address == pickedHost?.address

  // Picks the host without connecting, for one that connects by itself
  fun pick(host: HidHost) {
    pickedHost = host
  }

  fun connect(host: HidHost) {
    pickedHost = host
    connectToPicked()
  }

  fun disconnect() {
    pickedHost = null
    closeLink()
    // Also on stop() and openPairing: an old timeout or error is no reason for this one
    setConnection(HidConnection.Disconnected(), replacesReason = true)
  }

  // After an error: forgets the host and the link, whatever state they were in
  fun fail() {
    pickedHost = null
    HidErrors.catching({ HidErrors.log("Closing the link failed", it) }) { closeLink() }
    link = null
    setConnection(HidConnection.Disconnected(DisconnectReason.ERROR), replacesReason = true)
  }

  fun onRegistered() {
    connectToPicked()
  }

  fun onUnregistered() {
    link = null
    setConnection(HidConnection.Disconnected())
  }

  fun onLinkChanged(host: HidHost, state: LinkState) {
    val wasClosing = link?.state == LinkState.DISCONNECTING
    link = ChannelLink(host, state).takeIf { state != LinkState.DISCONNECTED }

    val isConnecting = connection is HidConnection.Connecting
    when {
      state == LinkState.CONNECTED && isPicked(host) -> setConnection(HidConnection.Connected(host))
      // The previous link was in the way
      isConnecting && (wasClosing || !isPicked(host)) -> openLink()
      state == LinkState.DISCONNECTED -> setConnection(HidConnection.Disconnected())
    }
  }

  private fun connectToPicked() {
    val host = pickedHost ?: return
    if (!registration.isStarted) return
    if (link?.state == LinkState.CONNECTED && link?.isTo(host) == true) {
      setConnection(HidConnection.Connected(host))
      return
    }
    setConnection(HidConnection.Connecting(host))
    connectTimeout = scope.launch {
      delay(CONNECT_TIMEOUT_MS)
      closeLink()
      link = null
      setConnection(HidConnection.Disconnected(DisconnectReason.TIMEOUT))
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
      if (link?.isTo(host) != true) closeLink()
      return
    }
    if (hid.connect(bluetooth.remoteDevice(host.address))) {
      link = ChannelLink(host, LinkState.CONNECTING)
    } else {
      setConnection(HidConnection.Disconnected())
    }
  }

  private fun closeLink() {
    val host = link?.host ?: return
    registration.hidDevice?.disconnect(bluetooth.remoteDevice(host.address))
    link = ChannelLink(host, LinkState.DISCONNECTING)
  }

  private fun setConnection(next: HidConnection, replacesReason: Boolean = false) {
    connectTimeout?.cancel()
    if (next == connection) return
    // Keeps the reason, e.g. the link closing after a timeout is no new disconnect
    if (!replacesReason && next is HidConnection.Disconnected && connection is HidConnection.Disconnected) {
      return
    }
    connection = next
    onConnectionChange(next)
  }
}
