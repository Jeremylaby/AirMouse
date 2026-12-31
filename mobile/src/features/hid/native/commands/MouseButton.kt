package com.jeremylaby.airmouse.hid.commands

import expo.modules.kotlin.types.Enumerable

// Expo matches enums by their single stored field, so the HID code is a computed property.
enum class MouseButton(val value: String) : Enumerable {
  LEFT("left"),
  RIGHT("right");

  val mask: Int
    get() = when (this) {
      LEFT -> 0x01
      RIGHT -> 0x02
    }
}
