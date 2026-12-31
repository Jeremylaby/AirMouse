package com.jeremylaby.airmouse.hid

import expo.modules.kotlin.types.Enumerable

enum class MouseCommandType(val value: String) : Enumerable {
  MOVE("move"),
  PRESS("press"),
  RELEASE("release"),
  CLICK("click"),
}
