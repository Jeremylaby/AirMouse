package com.jeremylaby.airmouse.hid

import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.Enumerable
import expo.modules.kotlin.types.OptimizedRecord

// Commands from JS, the same shapes as in shared/host/types.ts.
// Expo matches enums by their single stored field, so the HID codes are computed properties.

enum class MouseCommandType(val value: String) : Enumerable {
  MOVE("move"),
  PRESS("press"),
  RELEASE("release"),
  CLICK("click"),
}

enum class MouseButton(val value: String) : Enumerable {
  LEFT("left"),
  RIGHT("right");

  val mask: Int
    get() = when (this) {
      LEFT -> 0x01
      RIGHT -> 0x02
    }
}

@OptimizedRecord
class MouseCommand : Record {
  @Field
  val type: MouseCommandType = MouseCommandType.MOVE

  @Field
  val dx: Int = 0

  @Field
  val dy: Int = 0

  @Field
  val button: MouseButton = MouseButton.LEFT
}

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

@OptimizedRecord
class KeyCombo : Record {
  @Field
  val modifiers: List<KeyModifier> = emptyList()

  @Field
  val key: Key = Key.TAB
}
