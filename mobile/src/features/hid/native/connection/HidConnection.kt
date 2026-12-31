package com.jeremylaby.airmouse.hid.connection

import com.jeremylaby.airmouse.hid.remote.HidHost

internal sealed interface HidConnection {
  data class Disconnected(val reason: DisconnectReason? = null) : HidConnection

  data class Connecting(val host: HidHost) : HidConnection

  data class Connected(val host: HidHost) : HidConnection
}
