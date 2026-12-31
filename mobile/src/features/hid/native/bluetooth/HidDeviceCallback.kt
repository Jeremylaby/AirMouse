package com.jeremylaby.airmouse.hid.bluetooth

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothHidDevice
import android.os.Build
import androidx.annotation.RequiresApi
import com.jeremylaby.airmouse.hid.errors.HidErrors
import com.jeremylaby.airmouse.hid.virtual.HidReport
import kotlinx.coroutines.CompletableDeferred

// Android's callback for one attempt to register. Android may still call it after the next attempt
// or after stop(), so the registration retires it and it ignores those late calls.
// Android calls it on the registration's single-threaded dispatcher.
@RequiresApi(Build.VERSION_CODES.P)
@SuppressLint("MissingPermission")
internal class HidDeviceCallback(
  private val hid: BluetoothHidDevice,
  private val onStatusChange: (registered: Boolean) -> Unit,
  private val onLinkChange: (device: BluetoothDevice, state: Int) -> Unit,
  // null when the host must not get this report
  private val reportFor: (device: BluetoothDevice, id: Int) -> HidReport?,
) : BluetoothHidDevice.Callback() {
  private var isRetired = false

  // Completes with Android's answer to this attempt
  val confirmation = CompletableDeferred<Boolean>()

  fun retire() {
    isRetired = true
  }

  override fun onAppStatusChanged(pluggedDevice: BluetoothDevice?, registered: Boolean) {
    if (isRetired) return
    onStatusChange(registered)
    confirmation.complete(registered)
  }

  override fun onConnectionStateChanged(device: BluetoothDevice, state: Int) {
    if (!isRetired) onLinkChange(device, state)
  }

  override fun onGetReport(device: BluetoothDevice, type: Byte, id: Byte, bufferSize: Int) {
    if (isRetired) return
    HidErrors.catching({ replyError(device, it) }) {
      val report = reportFor(device, id.toInt())
      if (type == BluetoothHidDevice.REPORT_TYPE_INPUT && report != null) {
        hid.replyReport(device, type, id, report.data)
      } else {
        hid.reportError(device, BluetoothHidDevice.ERROR_RSP_UNSUPPORTED_REQ)
      }
    }
  }

  // The host always gets an answer. A failed one is only a dropped report: the host asks again
  // or uses the next one.
  private fun replyError(device: BluetoothDevice, error: Exception) {
    HidErrors.log("Answering GET_REPORT failed", error)
    HidErrors.catching({ HidErrors.log("Reporting the GET_REPORT error failed", it) }) {
      hid.reportError(device, BluetoothHidDevice.ERROR_RSP_UNKNOWN)
    }
  }
}
