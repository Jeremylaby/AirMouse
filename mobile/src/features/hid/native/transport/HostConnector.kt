package com.jeremylaby.airmouse.hid.transport

import com.jeremylaby.airmouse.hid.remote.HidHost

// Opens and closes links to hosts. The answers come to HidTransportListener.onLinkChanged.
internal interface HostConnector {
  val isStarted: Boolean

  // true when registered. Otherwise renews the registration and returns false:
  // onRegistered, onUnregistered or the connect timeout follows.
  fun ensureOpen(): Boolean

  // false when the transport refused at once
  fun connect(host: HidHost): Boolean

  fun disconnect(host: HidHost)
}
