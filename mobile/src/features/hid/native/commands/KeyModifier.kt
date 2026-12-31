package com.jeremylaby.airmouse.hid.commands

import expo.modules.kotlin.types.Enumerable

// Expo matches enums by their single stored field, so keep it the only one.
enum class KeyModifier(val value: String) : Enumerable {
  CTRL("ctrl"),
  SHIFT("shift"),
  ALT("alt"),
  META("meta"),
}
