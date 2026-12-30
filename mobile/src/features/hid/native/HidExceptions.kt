package com.jeremylaby.airmouse.hid

import expo.modules.kotlin.exception.CodedException

// Expo derives the JS error codes from the class names, e.g. ERR_BLUETOOTH_OFF.

internal class HidNotSupportedException :
  CodedException("This phone cannot act as a Bluetooth mouse and keyboard")

internal class BluetoothOffException :
  CodedException("Bluetooth is turned off")

internal class HidUnavailableException :
  CodedException("The Bluetooth HID service of this phone is not available")

internal class HidStoppedException :
  CodedException("The HID device was stopped before it was registered")

internal class HidRegistrationException :
  CodedException("Android refused to register the phone as a mouse and keyboard, another app may be using it")
