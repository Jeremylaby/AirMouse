package com.jeremylaby.airmouse.hid.connection

import com.jeremylaby.airmouse.hid.remote.HidHost
import com.jeremylaby.airmouse.hid.transport.LinkState

// The transport's link to a host, picked by the user or not. There is at most one.
internal data class ChannelLink(val host: HidHost, val state: LinkState) {
  fun isTo(other: HidHost) = host.address == other.address
}
