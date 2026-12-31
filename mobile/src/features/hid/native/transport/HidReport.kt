package com.jeremylaby.airmouse.hid.transport

// data does not include the report id, Android adds it.
internal class HidReport(val id: Int, val data: ByteArray)
