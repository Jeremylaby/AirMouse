package com.jeremylaby.airmouse.hid.commands

import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord

// From JS, the same shape as in shared/host/types.ts
@OptimizedRecord
class KeyCombo : Record {
  @Field
  val modifiers: List<KeyModifier> = emptyList()

  @Field
  val key: Key = Key.TAB
}
