package com.jeremylaby.airmouse.hid.sending

import android.annotation.SuppressLint
import android.os.Build
import androidx.annotation.RequiresApi
import com.jeremylaby.airmouse.hid.bluetooth.HidRegistration
import com.jeremylaby.airmouse.hid.commands.KeyCombo
import com.jeremylaby.airmouse.hid.commands.MouseCommand
import com.jeremylaby.airmouse.hid.connection.HostLink
import com.jeremylaby.airmouse.hid.errors.HidErrors
import com.jeremylaby.airmouse.hid.virtual.HidKeyboard
import com.jeremylaby.airmouse.hid.virtual.HidMouse
import com.jeremylaby.airmouse.hid.virtual.HidReport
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
@RequiresApi(Build.VERSION_CODES.P)
@SuppressLint("MissingPermission")
internal class ReportSender(
  private val registration: HidRegistration,
  private val link: HostLink,
  private val scope: CoroutineScope,
  private val onFailure: (Exception) -> Unit,
) {
  private val mouse = HidMouse()
  private val keyboard = HidKeyboard()
  private var keyReleaseRepeat: Job? = null
  private var failures = 0

  fun sendMouse(command: MouseCommand) = dropOnError {
    if (isConnected()) mouse.reportsFor(command).forEach(::send)
  }

  fun sendKeys(keys: KeyCombo) = dropOnError {
    if (!isConnected()) return@dropOnError
    // First, so the release is repeated even when sending the combo fails after the press
    repeatKeyRelease()
    keyboard.reportsFor(keys).forEach(::send)
  }

  fun releaseButtons() = dropOnError {
    if (isConnected() && mouse.hasHeldButtons) send(mouse.releaseAll())
  }

  // The host already let go of the buttons. The next connection reports its first failure again.
  fun onLinkEnded() {
    mouse.releaseAll()
    failures = 0
  }

  // For the host's GET_REPORT
  fun currentReport(id: Int): HidReport? =
    listOf(mouse.currentReport(), keyboard.currentReport()).find { it.id == id }

  // Android silently drops reports when the link is congested, and a host that missed the release
  // would repeat the key. Each combo is sent whole, so this can never cut a newer one short.
  private fun repeatKeyRelease() {
    keyReleaseRepeat?.cancel()
    keyReleaseRepeat = scope.launch {
      delay(KEY_RELEASE_REPEAT_MS)
      dropOnError { if (isConnected()) send(keyboard.currentReport()) }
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

  private fun isConnected() = link.connectedHost != null

  private fun send(report: HidReport) {
    registration.hidDevice?.sendReport(link.connectedHost, report.id, report.data)
  }
}
