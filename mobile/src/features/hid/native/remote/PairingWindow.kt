package com.jeremylaby.airmouse.hid.remote

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

// While the phone is discoverable, the first paired host that connects is taken.
// Not thread-safe: call it only on the scope's single-threaded dispatcher.
internal class PairingWindow(
  private val scope: CoroutineScope,
  private val paired: PairedHosts,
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
    if (!paired.isPaired(host)) return false
    close()
    return true
  }
}
