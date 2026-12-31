package com.jeremylaby.airmouse.hid.commands

import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord

// From JS, the same shape as in shared/host/types.ts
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
