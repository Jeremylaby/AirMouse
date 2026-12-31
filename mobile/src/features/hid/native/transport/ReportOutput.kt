package com.jeremylaby.airmouse.hid.transport

import com.jeremylaby.airmouse.hid.remote.HidHost
import com.jeremylaby.airmouse.hid.virtual.HidReport

internal interface ReportOutput {
  // Dropped while not registered
  fun send(host: HidHost, report: HidReport)
}
