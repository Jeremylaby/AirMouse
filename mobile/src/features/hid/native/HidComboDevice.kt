package com.jeremylaby.airmouse.hid

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothProfile
import android.os.Build
import androidx.annotation.RequiresApi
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
  private val dispatcher = Dispatchers.IO.limitedParallelism(1)
  private val scope = CoroutineScope(SupervisorJob() + dispatcher)
  private val registration =
    HidRegistration(bluetooth, scope, dispatcher, HidKeyboard.DESCRIPTOR + HidMouse.DESCRIPTOR, this)
  private val hosts = HostsWatcher(bluetooth, scope, ::onHostsChange)
  private val pairing = PairingWindow(scope)
  private val link = HostLink(registration, scope, ::onConnectionChange)
  private val reports = ReportSender(registration, link, scope)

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
      reports.releaseButtons()
      registration.onBackground()
    }
  }

  fun bondedHosts(): List<HidHost> = hosts.hosts()

  fun openPairing(seconds: Int) {
    scope.launch {
      dropHost()
      pairing.open(seconds)
    }
  }

  // Throws on the caller's thread, before any work is queued
  fun connect(address: String) {
    if (!registration.isStarted) throw HidStoppedException()
    val host = bluetooth.bondedDevice(address) ?: throw HostNotPairedException(address)
    scope.launch {
      pairing.close()
      if (!link.isPicked(host)) reports.releaseButtons()
      link.connect(host)
    }
  }

  fun disconnect() {
    scope.launch { dropHost() }
  }

  fun sendMouse(command: MouseCommand) {
    scope.launch { reports.sendMouse(command) }
  }

  fun sendKeys(keys: KeyCombo) {
    scope.launch { reports.sendKeys(keys) }
  }

  override fun onRegistered() {
    listener?.onRegistrationChange(null)
    link.onRegistered()
  }

  override fun onUnregistered() {
    link.onUnregistered()
  }

  override fun onFailed(error: CodedException) {
    listener?.onRegistrationChange(error.code)
  }

  override fun onLinkChanged(device: BluetoothDevice, state: Int) {
    if (state == BluetoothProfile.STATE_CONNECTED && pairing.take(device)) link.pick(device)
    link.onLinkChanged(device, state)
  }

  override fun currentReport(device: BluetoothDevice, id: Int): HidReport? {
    if (!link.isPicked(device)) return null
    return reports.currentReport(id)
  }

  private fun onHostsChange() {
    listener?.onHostsChange()
  }

  private fun onConnectionChange(connection: HidConnection) {
    if (connection !is HidConnection.Connected) reports.forgetButtons()
    listener?.onConnectionChange(connection)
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
}
