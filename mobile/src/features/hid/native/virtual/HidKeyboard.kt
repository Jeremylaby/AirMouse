package com.jeremylaby.airmouse.hid.virtual

import com.jeremylaby.airmouse.hid.commands.KeyCombo
import com.jeremylaby.airmouse.hid.transport.HidReport

private const val REPORT_ID = 1

// Keeps no state: a combo is pressed and released at once, so no key is ever held.
internal class HidKeyboard {
  fun reportsFor(keys: KeyCombo): List<HidReport> {
    val modifiers = keys.modifiers.fold(0) { mask, modifier -> mask or modifier.mask }
    return listOf(report(modifiers, keys.key.usage), currentReport())
  }

  fun currentReport(): HidReport = report(modifiers = 0, usage = 0)

  // Modifiers, a reserved byte, then up to 6 keys
  private fun report(modifiers: Int, usage: Int) =
    HidReport(REPORT_ID, bytesOf(modifiers, 0, usage, 0, 0, 0, 0, 0))

  companion object {
    val DESCRIPTOR = bytesOf(
      0x05, 0x01, // Usage Page (Generic Desktop)
      0x09, 0x06, // Usage (Keyboard)
      0xA1, 0x01, // Collection (Application)
      0x85, REPORT_ID, //   Report ID
      0x05, 0x07, //   Usage Page (Keyboard)
      0x19, 0xE0, //   Usage Minimum (Left Control)
      0x29, 0xE7, //   Usage Maximum (Right GUI)
      0x15, 0x00, //   Logical Minimum (0)
      0x25, 0x01, //   Logical Maximum (1)
      0x75, 0x01, //   Report Size (1)
      0x95, 0x08, //   Report Count (8)
      0x81, 0x02, //   Input (Data, Variable, Absolute), modifiers
      0x75, 0x08, //   Report Size (8)
      0x95, 0x01, //   Report Count (1)
      0x81, 0x03, //   Input (Constant), reserved
      0x19, 0x00, //   Usage Minimum (0)
      0x29, 0x65, //   Usage Maximum (101)
      0x15, 0x00, //   Logical Minimum (0)
      0x25, 0x65, //   Logical Maximum (101)
      0x75, 0x08, //   Report Size (8)
      0x95, 0x06, //   Report Count (6)
      0x81, 0x00, //   Input (Data, Array), keys
      0xC0, //       End Collection
    )
  }
}
