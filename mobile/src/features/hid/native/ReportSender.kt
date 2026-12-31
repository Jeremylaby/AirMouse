package com.jeremylaby.airmouse.hid

import android.annotation.SuppressLint
import android.os.Build
import androidx.annotation.RequiresApi
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private const val KEY_RELEASE_REPEAT_MS = 75L

// Turns mouse and keyboard commands into HID reports and sends them to the connected host.
// Drops them while no host is connected.
// Not thread-safe: call it only on the scope's single-threaded dispatcher.
@RequiresApi(Build.VERSION_CODES.P)
@SuppressLint("MissingPermission")
internal class ReportSender(
  private val registration: HidRegistration,
  private val link: HostLink,
  private val scope: CoroutineScope,
) {
  private val mouse = HidMouse()
  private val keyboard = HidKeyboard()
  private var keyReleaseRepeat: Job? = null

  fun sendMouse(command: MouseCommand) {
    if (isConnected()) mouse.reportsFor(command).forEach(::send)
  }

  fun sendKeys(keys: KeyCombo) {
    if (!isConnected()) return
    keyboard.reportsFor(keys).forEach(::send)
    repeatKeyRelease()
  }

  fun releaseButtons() {
    if (isConnected() && mouse.hasHeldButtons) send(mouse.releaseAll())
  }

  // The host already let go of them, e.g. when the link ended
  fun forgetButtons() {
    mouse.releaseAll()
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
      if (isConnected()) send(keyboard.currentReport())
    }
  }

  private fun isConnected() = link.connectedHost != null

  private fun send(report: HidReport) {
    registration.hidDevice?.sendReport(link.connectedHost, report.id, report.data)
  }
}
