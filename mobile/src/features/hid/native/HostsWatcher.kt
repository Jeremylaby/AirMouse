package com.jeremylaby.airmouse.hid

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.channels.BufferOverflow
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.launch

// The hosts the phone is paired with. While started, changes emits when one is paired or unpaired.
// Not thread-safe: call start and stop only on the scope's single-threaded dispatcher.
internal class HostsWatcher(
  private val bluetooth: PhoneBluetooth,
  private val scope: CoroutineScope,
) {
  private val changesFlow = MutableSharedFlow<Unit>(
    extraBufferCapacity = 1,
    onBufferOverflow = BufferOverflow.DROP_OLDEST,
  )
  private var watch: Job? = null

  val changes: SharedFlow<Unit> = changesFlow.asSharedFlow()

  // Safe from any thread
  fun hosts(): List<HidHost> = bluetooth.bondedHosts().map(HidHost::of)

  fun start() {
    if (watch?.isActive == true) return
    watch = scope.launch {
      bluetooth.bondChanges().collect { changesFlow.tryEmit(Unit) }
    }
  }

  fun stop() {
    watch?.cancel()
  }
}
