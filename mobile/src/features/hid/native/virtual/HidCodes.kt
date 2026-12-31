package com.jeremylaby.airmouse.hid.virtual

import com.jeremylaby.airmouse.hid.commands.Key
import com.jeremylaby.airmouse.hid.commands.KeyModifier
import com.jeremylaby.airmouse.hid.commands.MouseButton

// HID codes of the commands from JS

internal val MouseButton.mask: Int
  get() = when (this) {
    MouseButton.LEFT -> 0x01
    MouseButton.RIGHT -> 0x02
  }

internal val KeyModifier.mask: Int
  get() = when (this) {
    KeyModifier.CTRL -> 0x01
    KeyModifier.SHIFT -> 0x02
    KeyModifier.ALT -> 0x04
    KeyModifier.META -> 0x08
  }

// Usage IDs from the Keyboard page (0x07) of the HID Usage Tables
internal val Key.usage: Int
  get() = when (this) {
    Key.TAB -> 0x2B
    Key.LEFT -> 0x50
    Key.RIGHT -> 0x4F
    Key.UP -> 0x52
    Key.D -> 0x07
    Key.F11 -> 0x44
    Key.LEFT_BRACKET -> 0x2F
    Key.RIGHT_BRACKET -> 0x30
    Key.C -> 0x06
    Key.V -> 0x19
    Key.DIGIT_3 -> 0x20
    Key.PRINT_SCREEN -> 0x46
  }
