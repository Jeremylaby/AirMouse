package com.jeremylaby.airmouse.hid

internal sealed interface HidConnection {
  fun toMap(): Map<String, Any>

  data object Disconnected : HidConnection {
    override fun toMap() = mapOf("state" to "disconnected")
  }

  data class Connecting(val host: HidHost) : HidConnection {
    override fun toMap() = mapOf("state" to "connecting", "host" to host.toMap())
  }

  data class Connected(val host: HidHost) : HidConnection {
    override fun toMap() = mapOf("state" to "connected", "host" to host.toMap())
  }
}
