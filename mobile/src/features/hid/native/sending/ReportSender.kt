package com.jeremylaby.airmouse.hid.sending

import com.jeremylaby.airmouse.hid.commands.KeyCombo
import com.jeremylaby.airmouse.hid.commands.MouseCommand
import com.jeremylaby.airmouse.hid.errors.HidErrors
import com.jeremylaby.airmouse.hid.remote.HidHost
import com.jeremylaby.airmouse.hid.transport.ReportOutput
import com.jeremylaby.airmouse.hid.virtual.VirtualCombo
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private const val KEY_RELEASE_REPEAT_MS = 75L
private const val LOGGED_FAILURES_EVERY = 100

// Turns mouse and keyboard commands into HID reports and sends them to the connected host.
// Drops them while no host is connected. A report that fails is dropped too: at 100 Hz an error
// for each would flood JS, so only the first one per connection goes to onFailure.
// Not thread-safe: call it only on the scope's single-threaded dispatcher.
internal class ReportSender(
  // null when not connected
  private val connectedHost: () -> HidHost?,
  private val output: ReportOutput,
  private val combo: VirtualCombo,
  private val scope: CoroutineScope,
  private val onFailure: (Exception) -> Unit,
) {
  private var keyReleaseRepeat: Job? = null
  private var failures = 0

  // The host is looked up before the combo changes, so nothing changes while not connected
  fun sendMouse(command: MouseCommand) = dropOnError {
    val host = connectedHost() ?: return@dropOnError
    combo.mouseReports(command).forEach { output.send(host, it) }
  }

  fun sendKeys(keys: KeyCombo) = dropOnError {
    val host = connectedHost() ?: return@dropOnError
    // First, so the release is repeated even when sending the combo fails after the press
    repeatKeyRelease()
    combo.keyReports(keys).forEach { output.send(host, it) }
  }

  fun releaseButtons() = dropOnError {
    val host = connectedHost() ?: return@dropOnError
    combo.releaseHeldButtons()?.let { output.send(host, it) }
  }

  // The host already let go of the buttons. The next connection reports its first failure again.
  fun onLinkEnded() {
    combo.forgetButtons()
    failures = 0
  }

  // Android silently drops reports when the link is congested, and a host that missed the release
  // would repeat the key. Each combo is sent whole, so this can never cut a newer one short.
  private fun repeatKeyRelease() {
    keyReleaseRepeat?.cancel()
    keyReleaseRepeat = scope.launch {
      delay(KEY_RELEASE_REPEAT_MS)
      dropOnError {
        val host = connectedHost() ?: return@dropOnError
        output.send(host, combo.keyboardReport())
      }
    }
  }

  private inline fun dropOnError(block: () -> Unit) = HidErrors.catching(::onSendError, block)

  private fun onSendError(error: Exception) {
    failures++
    if (failures == 1) {
      onFailure(error)
    } else if (failures % LOGGED_FAILURES_EVERY == 0) {
      HidErrors.log("$failures reports dropped on this connection", error)
    }
  }
}
