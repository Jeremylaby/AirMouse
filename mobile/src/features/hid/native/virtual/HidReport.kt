package com.jeremylaby.airmouse.hid.virtual

// data does not include the report id, Android adds it.
internal class HidReport(val id: Int, val data: ByteArray)

internal fun bytesOf(vararg values: Int) = ByteArray(values.size) { values[it].toByte() }
