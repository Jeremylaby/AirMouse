package com.jeremylaby.airmouse.hid.virtual

internal fun bytesOf(vararg values: Int) = ByteArray(values.size) { values[it].toByte() }
