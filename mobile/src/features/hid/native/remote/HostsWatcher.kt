package com.jeremylaby.airmouse.hid.remote

import com.jeremylaby.airmouse.hid.bluetooth.PhoneBluetooth
import com.jeremylaby.airmouse.hid.bluetooth.toHidHost
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

// The hosts the phone is paired with. While started, onChange is called when one is paired or unpaired.
// Not thread-safe: call start and stop only on the scope's single-threaded dispatcher.
internal class HostsWatcher(
  private val bluetooth: PhoneBluetooth,
  private val scope: CoroutineScope,
  private val onChange: () -> Unit,
) {
  private var watch: Job? = null

  // Safe from any thread
  fun hosts(): List<HidHost> = bluetooth.bondedHosts().map { it.toHidHost() }

  fun start() {
    if (watch?.isActive == true) return
    watch = scope.launch {
      bluetooth.bondChanges().collect { onChange() }
    }
  }

  fun stop() {
    watch?.cancel()
  }
}
