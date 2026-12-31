package com.jeremylaby.airmouse.hid

import android.annotation.SuppressLint
import android.os.Build
import androidx.annotation.RequiresApi
import com.jeremylaby.airmouse.hid.bluetooth.BluetoothHidTransport
import com.jeremylaby.airmouse.hid.bluetooth.PhoneBluetooth
import com.jeremylaby.airmouse.hid.bluetooth.BondedHosts
import com.jeremylaby.airmouse.hid.commands.KeyCombo
import com.jeremylaby.airmouse.hid.commands.MouseCommand
import com.jeremylaby.airmouse.hid.connection.HidConnection
import com.jeremylaby.airmouse.hid.connection.HostLink
import com.jeremylaby.airmouse.hid.errors.HidErrorHandler
import com.jeremylaby.airmouse.hid.errors.HidErrors
import com.jeremylaby.airmouse.hid.errors.HidInternalException
import com.jeremylaby.airmouse.hid.errors.HidOperation
import com.jeremylaby.airmouse.hid.errors.HidStoppedException
import com.jeremylaby.airmouse.hid.errors.HostNotPairedException
import com.jeremylaby.airmouse.hid.events.HidComboDeviceListener
import com.jeremylaby.airmouse.hid.events.HidEvents
import com.jeremylaby.airmouse.hid.remote.HidHost
import com.jeremylaby.airmouse.hid.remote.HostsWatcher
import com.jeremylaby.airmouse.hid.remote.PairingWindow
import com.jeremylaby.airmouse.hid.sending.ReportSender
import com.jeremylaby.airmouse.hid.transport.HidTransportListener
import com.jeremylaby.airmouse.hid.transport.LinkState
import com.jeremylaby.airmouse.hid.virtual.HidReport
import com.jeremylaby.airmouse.hid.virtual.VirtualCombo
import expo.modules.kotlin.exception.CodedException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

// The phone as a mouse + keyboard. Composes the parts and passes commands and signals between them.
// Public methods may be called from any thread; the work of all parts runs in order on one dispatcher.
@RequiresApi(Build.VERSION_CODES.P)
@SuppressLint("MissingPermission")
internal class HidComboDevice(
  private val bluetooth: PhoneBluetooth,
  listener: HidComboDeviceListener,
) : HidTransportListener {
  private val events = HidEvents(listener)
  private val dispatcher = Dispatchers.IO.limitedParallelism(1)
  private val errors = HidErrorHandler(events::error, recoveries(), dispatcher)
  private val scope = errors.scope
  private val combo = VirtualCombo()
  private val transport = BluetoothHidTransport(bluetooth, scope, combo.descriptor, this)
  private val paired = BondedHosts(bluetooth)
  private val hosts = HostsWatcher(paired, scope, events::hostsChanged)
  private val pairing = PairingWindow(scope, paired)
  private val link = HostLink(transport, scope, ::onConnectionChange)

  // A failed report is dropped, sending goes on: the next one may get through
  private val reports =
    ReportSender({ link.connectedHost }, transport, combo, scope) { errors.fail(HidOperation.REPORT, it) }

  val connection: HidConnection get() = link.connection

  suspend fun start() = withContext(dispatcher) {
    hosts.start()
    try {
      transport.start()
    } finally {
      // A failed or cancelled start leaves the registration stopped. A start that stop() interrupted
      // resumes only after a newer start may have begun, so the watch stops only when nothing runs.
      if (!transport.isStarted) hosts.stop()
    }
  }

  fun stop() = launchGuarded(HidOperation.REGISTRATION) { shutDown() }

  fun destroy() {
    scope.launch {
      events.clear()
      try {
        HidErrors.catching({ HidErrors.log("Shutting down failed", it) }) { shutDown() }
      } finally {
        scope.cancel()
      }
    }
  }

  fun onForeground() = launchGuarded(HidOperation.REGISTRATION) { transport.onForeground() }

  fun onBackground() {
    scope.launch {
      reports.releaseButtons()
      errors.guard(HidOperation.REGISTRATION) { transport.onBackground() }
    }
  }

  fun bondedHosts(): List<HidHost> = hosts.hosts()

  fun openPairing(seconds: Int) = launchGuarded(HidOperation.PAIRING) {
    dropHost()
    pairing.open(seconds)
  }

  // Never throws: JS calls it from a tap, where an error would be fatal. Errors go to onError.
  fun connect(address: String) = launchGuarded(HidOperation.CONNECTION) { connectTo(address) }

  fun disconnect() = launchGuarded(HidOperation.CONNECTION) { dropHost() }

  fun sendMouse(command: MouseCommand) {
    scope.launch { reports.sendMouse(command) }
  }

  fun sendKeys(keys: KeyCombo) {
    scope.launch { reports.sendKeys(keys) }
  }

  override fun onRegistered() {
    events.registrationChanged(null)
    errors.guard(HidOperation.CONNECTION) { link.onRegistered() }
  }

  override fun onUnregistered() = errors.guard(HidOperation.CONNECTION) { link.onUnregistered() }

  override fun onFailed(error: CodedException) {
    // JS shows the problem and retries with stop() and start()
    events.registrationChanged(error.code)
    if (error is HidInternalException) errors.report(HidOperation.REGISTRATION, error)
  }

  override fun onLinkChanged(host: HidHost, state: LinkState) {
    errors.guard(HidOperation.PAIRING) {
      if (state == LinkState.CONNECTED && pairing.take(host)) link.pick(host)
    }
    errors.guard(HidOperation.CONNECTION) { link.onLinkChanged(host, state) }
  }

  override fun currentReport(host: HidHost, id: Int): HidReport? {
    if (!link.isPicked(host)) return null
    return combo.currentReport(id)
  }

  // Queues the operation on the dispatcher, its errors go to the error handler
  private fun launchGuarded(operation: HidOperation, block: () -> Unit) {
    scope.launch { errors.guard(operation, block) }
  }

  private fun onConnectionChange(connection: HidConnection) {
    if (connection !is HidConnection.Connected) reports.onLinkEnded()
    events.connectionChanged(connection)
  }

  // Checked here, in order, so a connect queued before stop() does not pick the host again
  private fun connectTo(address: String) {
    if (!transport.isStarted) {
      errors.report(HidOperation.CONNECTION, HidStoppedException())
      return
    }
    val host = paired.find(address)
    if (host == null) {
      errors.report(HidOperation.CONNECTION, HostNotPairedException(address))
      // The JS list still shows the host, so it refreshes and the host disappears
      events.hostsChanged()
      return
    }
    pairing.close()
    if (!link.isPicked(host)) reports.releaseButtons()
    link.connect(host)
  }

  private fun recoveries() = mapOf<HidOperation, (CodedException) -> Unit>(
    HidOperation.PAIRING to { dropHost() },
    HidOperation.CONNECTION to { reset() },
    HidOperation.INTERNAL to { reset() },
    HidOperation.REGISTRATION to ::stopAfterError,
    HidOperation.REPORT to {},
  )

  private fun shutDown() {
    hosts.stop()
    dropHost()
    transport.stop()
  }

  // Like stop(). JS shows the problem and retries with stop() and start().
  private fun stopAfterError(error: CodedException) {
    hosts.stop()
    reset()
    transport.stop()
    events.registrationChanged(error.code)
  }

  private fun dropHost() {
    pairing.close()
    reports.releaseButtons()
    link.disconnect()
  }

  // Drops the host and the link without trusting their state
  private fun reset() {
    pairing.close()
    reports.releaseButtons()
    link.fail()
  }
}
