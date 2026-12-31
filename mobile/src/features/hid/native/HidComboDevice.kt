package com.jeremylaby.airmouse.hid

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothProfile
import android.os.Build
import androidx.annotation.RequiresApi
import expo.modules.kotlin.exception.CodedException
import kotlinx.coroutines.CoroutineExceptionHandler
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

// The phone as a mouse + keyboard. Composes the parts and passes commands and signals between them.
// Public methods may be called from any thread; the work of all parts runs in order on one dispatcher.
// An error in an operation is logged, recovered from by what the operation was, and sent to onError.
@RequiresApi(Build.VERSION_CODES.P)
@SuppressLint("MissingPermission")
internal class HidComboDevice(
  private val bluetooth: PhoneBluetooth,
  listener: HidComboDeviceListener,
) : HidRegistrationListener {
  private val dispatcher = Dispatchers.IO.limitedParallelism(1)

  // The handler is the last resort for errors no operation caught, e.g. in a timer
  private val scope =
    CoroutineScope(SupervisorJob() + dispatcher + CoroutineExceptionHandler { _, e -> onUncaught(e) })
  private val registration =
    HidRegistration(bluetooth, scope, HidKeyboard.DESCRIPTOR + HidMouse.DESCRIPTOR, this)
  private val hosts = HostsWatcher(bluetooth, scope, ::onHostsChange)
  private val pairing = PairingWindow(scope)
  private val link = HostLink(registration, scope, ::onConnectionChange)
  private val reports = ReportSender(registration, link, scope, ::onReportFailure)

  private var listener: HidComboDeviceListener? = listener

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

  fun stop() {
    scope.launch { guard(HidOperation.REGISTRATION) { shutDown() } }
  }

  fun destroy() {
    scope.launch {
      listener = null
      try {
        HidErrors.catching({ HidErrors.log("Shutting down failed", it) }) { shutDown() }
      } finally {
        scope.cancel()
      }
    }
  }

  fun onForeground() {
    scope.launch { guard(HidOperation.REGISTRATION) { registration.onForeground() } }
  }

  fun onBackground() {
    scope.launch {
      reports.releaseButtons()
      guard(HidOperation.REGISTRATION) { registration.onBackground() }
    }
  }

  fun bondedHosts(): List<HidHost> = hosts.hosts()

  fun openPairing(seconds: Int) {
    scope.launch {
      guard(HidOperation.PAIRING) {
        dropHost()
        pairing.open(seconds)
      }
    }
  }

  // Never throws: JS calls it from a tap, where an error would be fatal. Errors go to onError.
  fun connect(address: String) {
    scope.launch { guard(HidOperation.CONNECTION) { connectTo(address) } }
  }

  fun disconnect() {
    scope.launch { guard(HidOperation.CONNECTION) { dropHost() } }
  }

  fun sendMouse(command: MouseCommand) {
    scope.launch { reports.sendMouse(command) }
  }

  fun sendKeys(keys: KeyCombo) {
    scope.launch { reports.sendKeys(keys) }
  }

  override fun onRegistered() {
    notify { it.onRegistrationChange(null) }
    guard(HidOperation.CONNECTION) { link.onRegistered() }
  }

  override fun onUnregistered() {
    guard(HidOperation.CONNECTION) { link.onUnregistered() }
  }

  override fun onFailed(error: CodedException) {
    // JS shows the problem and retries with stop() and start()
    notify { it.onRegistrationChange(error.code) }
    if (error is HidInternalException) report(HidOperation.REGISTRATION, error)
  }

  override fun onLinkChanged(device: BluetoothDevice, state: Int) {
    guard(HidOperation.PAIRING) {
      if (state == BluetoothProfile.STATE_CONNECTED && pairing.take(device)) link.pick(device)
    }
    guard(HidOperation.CONNECTION) { link.onLinkChanged(device, state) }
  }

  override fun currentReport(device: BluetoothDevice, id: Int): HidReport? {
    if (!link.isPicked(device)) return null
    return reports.currentReport(id)
  }

  private fun onHostsChange() {
    notify { it.onHostsChange() }
  }

  private fun onConnectionChange(connection: HidConnection) {
    if (connection !is HidConnection.Connected) reports.onLinkEnded()
    notify { it.onConnectionChange(connection) }
  }

  // Sending goes on: the next report may get through
  private fun onReportFailure(error: Exception) {
    HidErrors.log("Sending a report failed", error)
    report(HidOperation.REPORT, HidInternalException(error))
  }

  private fun onUncaught(error: Throwable) {
    HidErrors.log("Uncaught error", error)
    if (!scope.isActive) return
    scope.launch {
      // Nothing may escape here, or the handler would run again and again
      HidErrors.catching({ HidErrors.log("Handling an uncaught error failed", it) }) {
        recoverAndReport(HidOperation.INTERNAL, HidInternalException(error))
      }
    }
  }

  private inline fun guard(operation: HidOperation, block: () -> Unit) =
    HidErrors.catching({ fail(operation, it) }, block)

  private fun fail(operation: HidOperation, error: Exception) {
    HidErrors.log("${operation.value} failed", error)
    recoverAndReport(operation, HidInternalException(error))
  }

  private fun recoverAndReport(operation: HidOperation, error: CodedException) {
    recover(operation, error)
    report(operation, error)
  }

  private fun recover(operation: HidOperation, error: CodedException) {
    HidErrors.catching({ HidErrors.log("Recovering from a ${operation.value} error failed", it) }) {
      when (operation) {
        HidOperation.PAIRING -> dropHost()
        HidOperation.CONNECTION, HidOperation.INTERNAL -> reset()
        // Like stop(). JS shows the problem and retries with stop() and start().
        HidOperation.REGISTRATION -> {
          hosts.stop()
          reset()
          registration.stop()
          notify { it.onRegistrationChange(error.code) }
        }
        HidOperation.REPORT -> Unit
      }
    }
  }

  private fun report(operation: HidOperation, error: CodedException) {
    notify { it.onError(error.code, operation, error.message.orEmpty()) }
  }

  // Reporting never throws: an error from it would start a new recovery and report again
  private inline fun notify(event: (HidComboDeviceListener) -> Unit) {
    val target = listener ?: return
    HidErrors.catching({ HidErrors.log("Sending an event to JS failed", it) }) { event(target) }
  }

  // Checked here, in order, so a connect queued before stop() does not pick the host again
  private fun connectTo(address: String) {
    if (!registration.isStarted) {
      report(HidOperation.CONNECTION, HidStoppedException())
      return
    }
    val host = bluetooth.bondedDevice(address)
    if (host == null) {
      report(HidOperation.CONNECTION, HostNotPairedException(address))
      // The JS list still shows the host, so it refreshes and the host disappears
      onHostsChange()
      return
    }
    pairing.close()
    if (!link.isPicked(host)) reports.releaseButtons()
    link.connect(host)
  }

  private fun shutDown() {
    hosts.stop()
    dropHost()
    registration.stop()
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
