package com.jeremylaby.airmouse.hid.js

import com.jeremylaby.airmouse.hid.connection.HidConnection
import com.jeremylaby.airmouse.hid.remote.HidHost

// The shapes JS gets, see types.ts

internal fun HidHost.toMap() = mapOf("address" to address, "name" to name)

internal fun HidConnection.toMap(): Map<String, Any> = when (this) {
  is HidConnection.Disconnected -> buildMap {
    put("state", "disconnected")
    if (reason != null) put("reason", reason.value)
  }
  is HidConnection.Connecting -> mapOf("state" to "connecting", "host" to host.toMap())
  is HidConnection.Connected -> mapOf("state" to "connected", "host" to host.toMap())
}
