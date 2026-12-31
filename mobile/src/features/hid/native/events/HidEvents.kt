package com.jeremylaby.airmouse.hid.events

import com.jeremylaby.airmouse.hid.connection.HidConnection
import com.jeremylaby.airmouse.hid.errors.HidErrors
import com.jeremylaby.airmouse.hid.errors.HidOperation
import expo.modules.kotlin.exception.CodedException

// All signals to JS. Sending never throws: an error from it would start a new recovery and report
// again. Not thread-safe: call it only on the device's single-threaded dispatcher.
internal class HidEvents(listener: HidComboDeviceListener) {
  private var listener: HidComboDeviceListener? = listener

  fun hostsChanged() = notify { it.onHostsChange() }

  fun connectionChanged(connection: HidConnection) = notify { it.onConnectionChange(connection) }

  // null when registered
  fun registrationChanged(errorCode: String?) = notify { it.onRegistrationChange(errorCode) }

  fun error(operation: HidOperation, error: CodedException) =
    notify { it.onError(error.code, operation, error.message.orEmpty()) }

  // No events after destroy()
  fun clear() {
    listener = null
  }

  private inline fun notify(event: (HidComboDeviceListener) -> Unit) {
    val target = listener ?: return
    HidErrors.catching({ HidErrors.log("Sending an event to JS failed", it) }) { event(target) }
  }
}
