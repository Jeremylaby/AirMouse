package com.jeremylaby.airmouse.hid.bluetooth

import android.bluetooth.BluetoothDevice
import com.jeremylaby.airmouse.hid.virtual.HidReport
import expo.modules.kotlin.exception.CodedException

internal interface HidRegistrationListener {
  fun onRegistered()

  // Also called when an attempt to register fails
  fun onUnregistered()

  // Registering failed or Bluetooth was turned off
  fun onFailed(error: CodedException)

  fun onLinkChanged(device: BluetoothDevice, state: Int)

  // null when the host must not get this report
  fun currentReport(device: BluetoothDevice, id: Int): HidReport?
}
