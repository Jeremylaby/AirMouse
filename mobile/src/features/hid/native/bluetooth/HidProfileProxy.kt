package com.jeremylaby.airmouse.hid.bluetooth

import android.bluetooth.BluetoothHidDevice
import android.bluetooth.BluetoothProfile
import android.os.Build
import androidx.annotation.RequiresApi
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull

private const val PROXY_TIMEOUT_MS = 3_000L

// One request for Android's HID Device profile proxy. Android connects it asynchronously, drops it
// when Bluetooth is turned off and connects it again when Bluetooth is back.
// Runs on the scope's single-threaded dispatcher.
@RequiresApi(Build.VERSION_CODES.P)
internal class HidProfileProxy(
  private val bluetooth: PhoneBluetooth,
  private val scope: CoroutineScope,
  private val onConnected: () -> Unit,
  private val onDisconnected: () -> Unit,
) : BluetoothProfile.ServiceListener {
  private val proxy = MutableStateFlow<BluetoothHidDevice?>(null)
  private var isClosed = false

  // null while Android has not connected it
  val current: BluetoothHidDevice? get() = proxy.value

  fun request(): Boolean = bluetooth.requestProxy(BluetoothProfile.HID_DEVICE, this)

  // null when Android does not connect it in time
  suspend fun await(): BluetoothHidDevice? =
    withTimeoutOrNull(PROXY_TIMEOUT_MS) { proxy.filterNotNull().first() }

  fun close() {
    isClosed = true
    proxy.value?.let { bluetooth.closeProxy(BluetoothProfile.HID_DEVICE, it) }
    proxy.value = null
  }

  // Called on the main thread
  override fun onServiceConnected(profile: Int, connected: BluetoothProfile) {
    val job = scope.launch {
      if (isClosed) {
        bluetooth.closeProxy(profile, connected)
        return@launch
      }
      proxy.value = connected as BluetoothHidDevice
      onConnected()
    }
    // The job never runs once destroy() cancelled the scope, so the proxy would stay bound
    job.invokeOnCompletion { cause -> if (cause != null) bluetooth.closeProxy(profile, connected) }
  }

  // Called on the main thread
  override fun onServiceDisconnected(profile: Int) {
    scope.launch {
      if (isClosed) return@launch
      proxy.value = null
      onDisconnected()
    }
  }
}
