package com.jeremylaby.airmouse.hid.remote

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import com.jeremylaby.airmouse.hid.bluetooth.PhoneBluetooth
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

// While the phone is discoverable, the first paired host that connects is taken.
// Not thread-safe: call it only on the scope's single-threaded dispatcher.
@SuppressLint("MissingPermission")
internal class PairingWindow(
  private val scope: CoroutineScope,
  private val bluetooth: PhoneBluetooth,
) {
  private var timer: Job? = null

  fun open(seconds: Int) {
    close()
    timer = scope.launch { delay(seconds * 1000L) }
  }

  fun close() {
    timer?.cancel()
  }

  // Closes the window when it takes the host
  fun take(host: HidHost): Boolean {
    if (timer?.isActive != true) return false
    if (bluetooth.remoteDevice(host.address).bondState == BluetoothDevice.BOND_NONE) return false
    close()
    return true
  }
}
