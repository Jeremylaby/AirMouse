package com.jeremylaby.airmouse.hid.commands

import expo.modules.kotlin.types.Enumerable

// Expo matches enums by their single stored field, so the HID code is a computed property.
enum class Key(val value: String) : Enumerable {
  TAB("tab"),
  LEFT("left"),
  RIGHT("right"),
  UP("up"),
  D("d"),
  F11("f11"),
  LEFT_BRACKET("leftBracket"),
  RIGHT_BRACKET("rightBracket"),
  C("c"),
  V("v"),
  DIGIT_3("3"),
  PRINT_SCREEN("printScreen");

  // Usage IDs from the Keyboard page (0x07) of the HID Usage Tables
  val usage: Int
    get() = when (this) {
      TAB -> 0x2B
      LEFT -> 0x50
      RIGHT -> 0x4F
      UP -> 0x52
      D -> 0x07
      F11 -> 0x44
      LEFT_BRACKET -> 0x2F
      RIGHT_BRACKET -> 0x30
      C -> 0x06
      V -> 0x19
      DIGIT_3 -> 0x20
      PRINT_SCREEN -> 0x46
    }
}
