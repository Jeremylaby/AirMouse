package com.jeremylaby.airmouse.hid

// Why the connection ended, when it was not a plain disconnect
internal enum class DisconnectReason(val value: String) {
  TIMEOUT("timeout"),
  ERROR("error"),
}
