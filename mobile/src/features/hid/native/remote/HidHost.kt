package com.jeremylaby.airmouse.hid.remote

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice

internal data class HidHost(val address: String, val name: String) {
  fun toMap() = mapOf("address" to address, "name" to name)

  companion object {
    @SuppressLint("MissingPermission")
    fun of(device: BluetoothDevice) = HidHost(device.address, device.name ?: device.address)
  }
}
