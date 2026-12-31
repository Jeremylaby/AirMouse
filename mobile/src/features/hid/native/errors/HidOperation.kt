package com.jeremylaby.airmouse.hid.errors

// What the phone was doing when an error happened, sent to JS with the error
internal enum class HidOperation(val value: String) {
  PAIRING("pairing"),
  CONNECTION("connection"),
  REGISTRATION("registration"),
  REPORT("report"),
  INTERNAL("internal"),
}
