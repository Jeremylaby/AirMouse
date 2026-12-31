package com.jeremylaby.airmouse.hid.remote

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

// The hosts the phone is paired with. While started, onChange is called when one is paired or unpaired.
// Not thread-safe: call start and stop only on the scope's single-threaded dispatcher.
internal class HostsWatcher(
  private val paired: PairedHosts,
  private val scope: CoroutineScope,
  private val onChange: () -> Unit,
) {
  private var watch: Job? = null

  // Safe from any thread
  fun hosts(): List<HidHost> = paired.all()

  fun start() {
    if (watch?.isActive == true) return
    watch = scope.launch {
      paired.changes().collect { onChange() }
    }
  }

  fun stop() {
    watch?.cancel()
  }
}
