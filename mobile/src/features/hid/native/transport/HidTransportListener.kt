package com.jeremylaby.airmouse.hid.transport

import com.jeremylaby.airmouse.hid.remote.HidHost
import com.jeremylaby.airmouse.hid.virtual.HidReport
import expo.modules.kotlin.exception.CodedException

// What the transport tells the device. Called synchronously on the device's dispatcher.
internal interface HidTransportListener {
  fun onRegistered()

  // Also called when an attempt to register fails
  fun onUnregistered()

  // Registering failed or Bluetooth was turned off
  fun onFailed(error: CodedException)

  fun onLinkChanged(host: HidHost, state: LinkState)

  // null when the host must not get this report
  fun currentReport(host: HidHost, id: Int): HidReport?
}
