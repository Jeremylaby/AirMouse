package com.jeremylaby.airmouse.hid.errors

import android.util.Log
import kotlinx.coroutines.CancellationException

// Logging and catching for errors the HID code recovers from. A cancellation is never an error.
internal object HidErrors {
  private const val TAG = "AirMouseHid"

  fun log(message: String, error: Throwable) {
    Log.e(TAG, message, error)
  }

  inline fun catching(onError: (Exception) -> Unit, block: () -> Unit) {
    try {
      block()
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      onError(e)
    }
  }
}
