package com.jeremylaby.airmouse.hid.transport

// How the device reaches hosts. Called only on the device's single-threaded dispatcher.
internal interface HidTransport : HostConnector, ReportOutput {
  // Registers the phone as the device. Throws a CodedException when that fails.
  suspend fun start()

  fun stop()

  fun onForeground()

  fun onBackground()
}
