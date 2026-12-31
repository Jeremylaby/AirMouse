package com.jeremylaby.airmouse.hid.connection

import com.jeremylaby.airmouse.hid.remote.HidHost

internal sealed interface HidConnection {
  fun toMap(): Map<String, Any>

  data class Disconnected(val reason: DisconnectReason? = null) : HidConnection {
    override fun toMap() = buildMap {
      put("state", "disconnected")
      if (reason != null) put("reason", reason.value)
    }
  }

  data class Connecting(val host: HidHost) : HidConnection {
    override fun toMap() = mapOf("state" to "connecting", "host" to host.toMap())
  }

  data class Connected(val host: HidHost) : HidConnection {
    override fun toMap() = mapOf("state" to "connected", "host" to host.toMap())
  }
}
