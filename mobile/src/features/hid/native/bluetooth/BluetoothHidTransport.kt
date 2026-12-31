package com.jeremylaby.airmouse.hid.bluetooth

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.os.Build
import androidx.annotation.RequiresApi
import com.jeremylaby.airmouse.hid.remote.HidHost
import com.jeremylaby.airmouse.hid.transport.HidReport
import com.jeremylaby.airmouse.hid.transport.HidTransport
import com.jeremylaby.airmouse.hid.transport.HidTransportListener
import kotlinx.coroutines.CoroutineScope

// The transport over Android's Bluetooth HID Device profile. Turns hosts back into Android devices.
// Not thread-safe: call it only on the scope's single-threaded dispatcher.
@RequiresApi(Build.VERSION_CODES.P)
@SuppressLint("MissingPermission")
internal class BluetoothHidTransport(
  private val bluetooth: PhoneBluetooth,
  scope: CoroutineScope,
  descriptor: ByteArray,
  listener: HidTransportListener,
) : HidTransport {
  private val registration = HidRegistration(bluetooth, scope, descriptor, listener)

  // Reports go to one host at a time, so the last lookup is kept
  private var lastDevice: BluetoothDevice? = null

  override val isStarted get() = registration.isStarted

  override suspend fun start() = registration.start()

  override fun stop() = registration.stop()

  override fun onForeground() = registration.onForeground()

  override fun onBackground() = registration.onBackground()

  override fun ensureOpen(): Boolean {
    if (registration.hidDevice != null) return true
    registration.renew()
    return false
  }

  override fun connect(host: HidHost): Boolean = registration.hidDevice?.connect(deviceOf(host)) ?: false

  override fun disconnect(host: HidHost) {
    registration.hidDevice?.disconnect(deviceOf(host))
  }

  override fun send(host: HidHost, report: HidReport) {
    registration.hidDevice?.sendReport(deviceOf(host), report.id, report.data)
  }

  private fun deviceOf(host: HidHost): BluetoothDevice {
    val cached = lastDevice
    if (cached?.address == host.address) return cached
    return bluetooth.remoteDevice(host.address).also { lastDevice = it }
  }
}
