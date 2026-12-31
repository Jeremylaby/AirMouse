package com.jeremylaby.airmouse.hid.events

import com.jeremylaby.airmouse.hid.connection.HidConnection
import com.jeremylaby.airmouse.hid.errors.HidOperation

internal interface HidComboDeviceListener {
  fun onConnectionChange(connection: HidConnection)

  fun onHostsChange()

  // null when registered
  fun onRegistrationChange(errorCode: String?)

  // An unexpected error the device recovered from
  fun onError(code: String, operation: HidOperation, message: String)
}
