package com.jeremylaby.airmouse.hid.connection

import android.bluetooth.BluetoothDevice

// Android's link to a host, picked by the user or not. There is at most one.
// state is a BluetoothProfile.STATE_* value.
internal data class AndroidLink(val device: BluetoothDevice, val state: Int)
