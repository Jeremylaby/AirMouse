package com.jeremylaby.airmouse.hid.virtual

import com.jeremylaby.airmouse.hid.commands.MouseButton
import com.jeremylaby.airmouse.hid.commands.MouseCommand
import com.jeremylaby.airmouse.hid.commands.MouseCommandType
import com.jeremylaby.airmouse.hid.transport.HidReport

private const val REPORT_ID = 2
private const val MAX_DELTA = 32767

internal class HidMouse {
  private var heldButtons = 0

  val hasHeldButtons get() = heldButtons != 0

  fun reportsFor(command: MouseCommand): List<HidReport> = when (command.type) {
    MouseCommandType.MOVE -> listOf(report(command.dx, command.dy))
    MouseCommandType.PRESS -> listOf(press(command.button))
    MouseCommandType.RELEASE -> listOf(release(command.button))
    MouseCommandType.CLICK -> listOf(press(command.button), release(command.button))
  }

  fun currentReport(): HidReport = report()

  fun releaseAll(): HidReport {
    heldButtons = 0
    return report()
  }

  private fun press(button: MouseButton): HidReport {
    heldButtons = heldButtons or button.mask
    return report()
  }

  private fun release(button: MouseButton): HidReport {
    heldButtons = heldButtons and button.mask.inv()
    return report()
  }

  // Buttons, then X and Y as 16-bit little endian
  private fun report(dx: Int = 0, dy: Int = 0): HidReport {
    val x = dx.coerceIn(-MAX_DELTA, MAX_DELTA)
    val y = dy.coerceIn(-MAX_DELTA, MAX_DELTA)
    return HidReport(REPORT_ID, bytesOf(heldButtons, x, x shr 8, y, y shr 8))
  }

  companion object {
    val DESCRIPTOR = bytesOf(
      0x05, 0x01, // Usage Page (Generic Desktop)
      0x09, 0x02, // Usage (Mouse)
      0xA1, 0x01, // Collection (Application)
      0x85, REPORT_ID, //   Report ID
      0x09, 0x01, //   Usage (Pointer)
      0xA1, 0x00, //   Collection (Physical)
      0x05, 0x09, //     Usage Page (Button)
      0x19, 0x01, //     Usage Minimum (1)
      0x29, 0x02, //     Usage Maximum (2)
      0x15, 0x00, //     Logical Minimum (0)
      0x25, 0x01, //     Logical Maximum (1)
      0x75, 0x01, //     Report Size (1)
      0x95, 0x02, //     Report Count (2)
      0x81, 0x02, //     Input (Data, Variable, Absolute)
      0x75, 0x06, //     Report Size (6)
      0x95, 0x01, //     Report Count (1)
      0x81, 0x03, //     Input (Constant), padding
      0x05, 0x01, //     Usage Page (Generic Desktop)
      0x09, 0x30, //     Usage (X)
      0x09, 0x31, //     Usage (Y)
      0x16, 0x01, 0x80, // Logical Minimum (-32767)
      0x26, 0xFF, 0x7F, // Logical Maximum (32767)
      0x75, 0x10, //     Report Size (16)
      0x95, 0x02, //     Report Count (2)
      0x81, 0x06, //     Input (Data, Variable, Relative)
      0xC0, //         End Collection
      0xC0, //       End Collection
    )
  }
}
