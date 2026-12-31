package com.jeremylaby.airmouse.hid.commands

import expo.modules.kotlin.types.Enumerable

// Expo matches enums by their single stored field, so keep it the only one.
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
  PRINT_SCREEN("printScreen"),
}
