package com.jeremylaby.airmouse.hid.bluetooth

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import com.jeremylaby.airmouse.hid.remote.HidHost

@SuppressLint("MissingPermission")
internal fun BluetoothDevice.toHidHost() = HidHost(address, name ?: address)
