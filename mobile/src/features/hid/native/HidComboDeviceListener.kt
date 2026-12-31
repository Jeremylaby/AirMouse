package com.jeremylaby.airmouse.hid

internal interface HidComboDeviceListener {
  fun onConnectionChange(connection: HidConnection)

  fun onHostsChange()

  // null when registered
  fun onRegistrationChange(errorCode: String?)

  // An unexpected error the device recovered from
  fun onError(code: String, operation: HidOperation, message: String)
}
