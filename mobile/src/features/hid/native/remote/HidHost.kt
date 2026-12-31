package com.jeremylaby.airmouse.hid.remote

// A computer the phone pairs with. The address identifies it, the name may change.
internal data class HidHost(val address: String, val name: String) {
  fun toMap() = mapOf("address" to address, "name" to name)
}
