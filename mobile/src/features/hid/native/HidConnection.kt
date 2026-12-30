package com.jeremylaby.airmouse.hid

internal data class HidHost(val address: String, val name: String) {
  fun toMap() = mapOf("address" to address, "name" to name)
}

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
