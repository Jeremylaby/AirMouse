package com.jeremylaby.airmouse.hid.transport

import kotlinx.coroutines.CoroutineScope

// The device builds its transport on its own scope, with its descriptor and as its listener
internal fun interface HidTransportFactory {
  fun create(scope: CoroutineScope, descriptor: ByteArray, listener: HidTransportListener): HidTransport
}
