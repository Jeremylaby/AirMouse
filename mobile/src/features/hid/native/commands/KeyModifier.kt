package com.jeremylaby.airmouse.hid.commands

import expo.modules.kotlin.types.Enumerable

// Expo matches enums by their single stored field, so the HID code is a computed property.
enum class KeyModifier(val value: String) : Enumerable {
  CTRL("ctrl"),
  SHIFT("shift"),
  ALT("alt"),
  META("meta");

  val mask: Int
    get() = when (this) {
      CTRL -> 0x01
      SHIFT -> 0x02
      ALT -> 0x04
      META -> 0x08
    }
}
