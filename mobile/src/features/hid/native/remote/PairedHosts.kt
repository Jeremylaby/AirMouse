package com.jeremylaby.airmouse.hid.remote

import kotlinx.coroutines.flow.Flow

// The hosts the phone is paired with
internal interface PairedHosts {
  // Only computers, safe from any thread
  fun all(): List<HidHost>

  // Any paired device with this address, null when there is none
  fun find(address: String): HidHost?

  // Also true while pairing is in progress
  fun isPaired(host: HidHost): Boolean

  // Emits when a device was paired or unpaired
  fun changes(): Flow<Unit>
}
