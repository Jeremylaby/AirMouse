package com.jeremylaby.airmouse.hid.virtual

import com.jeremylaby.airmouse.hid.commands.KeyCombo
import com.jeremylaby.airmouse.hid.commands.MouseCommand
import com.jeremylaby.airmouse.hid.transport.HidReport

// The mouse + keyboard the host sees: its descriptor, its reports and the buttons it holds.
internal class VirtualCombo {
  private val mouse = HidMouse()
  private val keyboard = HidKeyboard()

  val descriptor = HidKeyboard.DESCRIPTOR + HidMouse.DESCRIPTOR

  fun mouseReports(command: MouseCommand): List<HidReport> = mouse.reportsFor(command)

  fun keyReports(keys: KeyCombo): List<HidReport> = keyboard.reportsFor(keys)

  // No keys pressed
  fun keyboardReport(): HidReport = keyboard.currentReport()

  // null when no button is held
  fun releaseHeldButtons(): HidReport? = if (mouse.hasHeldButtons) mouse.releaseAll() else null

  // The host already let go of them, e.g. when the link ended
  fun forgetButtons() {
    mouse.releaseAll()
  }

  // For the host's GET_REPORT
  fun currentReport(id: Int): HidReport? =
    listOf(mouse.currentReport(), keyboard.currentReport()).find { it.id == id }
}
