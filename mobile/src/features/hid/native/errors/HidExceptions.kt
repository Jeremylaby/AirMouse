package com.jeremylaby.airmouse.hid.errors

import expo.modules.kotlin.exception.CodedException

// Codes are explicit: the ones Expo derives from class names change when R8 renames the classes.

internal class HidNotSupportedException : CodedException(
  "ERR_HID_NOT_SUPPORTED",
  "This phone cannot act as a Bluetooth mouse and keyboard",
  null,
)

internal class BluetoothOffException : CodedException(
  "ERR_BLUETOOTH_OFF",
  "Bluetooth is turned off",
  null,
)

internal class MissingPermissionsException(permissions: List<String>) : CodedException(
  "ERR_MISSING_PERMISSIONS",
  "Missing permissions: ${permissions.joinToString()}",
  null,
)

internal class HidUnavailableException : CodedException(
  "ERR_HID_UNAVAILABLE",
  "The Bluetooth HID service of this phone is not available",
  null,
)

internal class HidStoppedException : CodedException(
  "ERR_HID_STOPPED",
  "The HID device is not started, or was stopped before it was registered",
  null,
)

internal class HostNotPairedException(address: String) : CodedException(
  "ERR_HOST_NOT_PAIRED",
  "The phone is not paired with $address",
  null,
)

internal class HidInternalException(cause: Throwable) : CodedException(
  "ERR_HID_INTERNAL",
  "Unexpected error: ${cause.message ?: cause.javaClass.simpleName}",
  cause,
)

internal class HidRegistrationException : CodedException(
  "ERR_HID_REGISTRATION",
  "Android refused to register the phone as a mouse and keyboard, another app may be using it",
  null,
)
