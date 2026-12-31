package com.jeremylaby.airmouse.hid.bluetooth

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothHidDevice
import android.bluetooth.BluetoothProfile
import android.os.Build
import androidx.annotation.RequiresApi
import com.jeremylaby.airmouse.hid.errors.HidErrors
import com.jeremylaby.airmouse.hid.remote.HidHost
import com.jeremylaby.airmouse.hid.transport.HidReport
import com.jeremylaby.airmouse.hid.transport.LinkState
import kotlinx.coroutines.CompletableDeferred

// Android's callback for one attempt to register. Android may still call it after the next attempt
// or after stop(), so the registration retires it and it ignores those late calls.
// Android calls it on the registration's single-threaded dispatcher. It maps Android's devices and
// states to the device's own types.
@RequiresApi(Build.VERSION_CODES.P)
@SuppressLint("MissingPermission")
internal class HidDeviceCallback(
  private val hid: BluetoothHidDevice,
  private val onStatusChange: (registered: Boolean) -> Unit,
  private val onLinkChange: (host: HidHost, state: LinkState) -> Unit,
  // null when the host must not get this report
  private val reportFor: (host: HidHost, id: Int) -> HidReport?,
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
    if (isRetired) return
    val linkState = linkStateOf(state)
    if (linkState == null) {
      HidErrors.log("Unknown link state $state ignored", IllegalArgumentException())
      return
    }
    onLinkChange(device.toHidHost(), linkState)
  }

  override fun onGetReport(device: BluetoothDevice, type: Byte, id: Byte, bufferSize: Int) {
    if (isRetired) return
    HidErrors.catching({ replyError(device, it) }) {
      val report = reportFor(device.toHidHost(), id.toInt())
      if (type == BluetoothHidDevice.REPORT_TYPE_INPUT && report != null) {
        hid.replyReport(device, type, id, report.data)
      } else {
        hid.reportError(device, BluetoothHidDevice.ERROR_RSP_UNSUPPORTED_REQ)
      }
    }
  }

  private fun linkStateOf(state: Int): LinkState? = when (state) {
    BluetoothProfile.STATE_CONNECTING -> LinkState.CONNECTING
    BluetoothProfile.STATE_CONNECTED -> LinkState.CONNECTED
    BluetoothProfile.STATE_DISCONNECTING -> LinkState.DISCONNECTING
    BluetoothProfile.STATE_DISCONNECTED -> LinkState.DISCONNECTED
    else -> null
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
