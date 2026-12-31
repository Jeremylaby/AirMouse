package com.jeremylaby.airmouse.hid

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothProfile
import android.os.Build
import androidx.annotation.RequiresApi
import com.jeremylaby.airmouse.hid.bluetooth.HidRegistration
import com.jeremylaby.airmouse.hid.bluetooth.HidRegistrationListener
import com.jeremylaby.airmouse.hid.bluetooth.PhoneBluetooth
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
import com.jeremylaby.airmouse.hid.virtual.HidKeyboard
import com.jeremylaby.airmouse.hid.virtual.HidMouse
import com.jeremylaby.airmouse.hid.virtual.HidReport
import expo.modules.kotlin.exception.CodedException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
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
) : HidRegistrationListener {
  private val events = HidEvents(listener)
  private val errors: HidErrorHandler = HidErrorHandler(events::error, recoveries()) { scope }
  private val dispatcher = Dispatchers.IO.limitedParallelism(1)
  private val scope: CoroutineScope = CoroutineScope(SupervisorJob() + dispatcher + errors.uncaught)
  private val registration =
    HidRegistration(bluetooth, scope, HidKeyboard.DESCRIPTOR + HidMouse.DESCRIPTOR, this)
  private val hosts = HostsWatcher(bluetooth, scope, events::hostsChanged)
  private val pairing = PairingWindow(scope)
  private val link = HostLink(registration, scope, ::onConnectionChange)

  // A failed report is dropped, sending goes on: the next one may get through
  private val reports = ReportSender(registration, link, scope) { errors.fail(HidOperation.REPORT, it) }

  val connection: HidConnection get() = link.connection

  suspend fun start() = withContext(dispatcher) {
    hosts.start()
    try {
      registration.start()
    } finally {
      // A failed or cancelled start leaves the registration stopped. A start that stop() interrupted
      // resumes only after a newer start may have begun, so the watch stops only when nothing runs.
      if (!registration.isStarted) hosts.stop()
    }
  }

  fun stop() = run(HidOperation.REGISTRATION) { shutDown() }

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

  fun onForeground() = run(HidOperation.REGISTRATION) { registration.onForeground() }

  fun onBackground() {
    scope.launch {
      reports.releaseButtons()
      errors.guard(HidOperation.REGISTRATION) { registration.onBackground() }
    }
  }

  fun bondedHosts(): List<HidHost> = hosts.hosts()

  fun openPairing(seconds: Int) = run(HidOperation.PAIRING) {
    dropHost()
    pairing.open(seconds)
  }

  // Never throws: JS calls it from a tap, where an error would be fatal. Errors go to onError.
  fun connect(address: String) = run(HidOperation.CONNECTION) { connectTo(address) }

  fun disconnect() = run(HidOperation.CONNECTION) { dropHost() }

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

  override fun onLinkChanged(device: BluetoothDevice, state: Int) {
    errors.guard(HidOperation.PAIRING) {
      if (state == BluetoothProfile.STATE_CONNECTED && pairing.take(device)) link.pick(device)
    }
    errors.guard(HidOperation.CONNECTION) { link.onLinkChanged(device, state) }
  }

  override fun currentReport(device: BluetoothDevice, id: Int): HidReport? {
    if (!link.isPicked(device)) return null
    return reports.currentReport(id)
  }

  // Queues the operation on the dispatcher, its errors go to the error handler
  private fun run(operation: HidOperation, block: () -> Unit) {
    scope.launch { errors.guard(operation, block) }
  }

  private fun onConnectionChange(connection: HidConnection) {
    if (connection !is HidConnection.Connected) reports.onLinkEnded()
    events.connectionChanged(connection)
  }

  // Checked here, in order, so a connect queued before stop() does not pick the host again
  private fun connectTo(address: String) {
    if (!registration.isStarted) {
      errors.report(HidOperation.CONNECTION, HidStoppedException())
      return
    }
    val host = bluetooth.bondedDevice(address)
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
    registration.stop()
  }

  // Like stop(). JS shows the problem and retries with stop() and start().
  private fun stopAfterError(error: CodedException) {
    hosts.stop()
    reset()
    registration.stop()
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
