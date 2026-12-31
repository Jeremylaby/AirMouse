package com.jeremylaby.airmouse.hid.bluetooth

import android.app.Activity
import android.bluetooth.BluetoothAdapter
import android.content.Context
import android.content.Intent
import expo.modules.kotlin.activityresult.AppContextActivityResultContract

// Asks the user to make the phone discoverable for the given number of seconds.
internal class DiscoverableContract : AppContextActivityResultContract<Int, Boolean> {
  override fun createIntent(context: Context, input: Int): Intent =
    Intent(BluetoothAdapter.ACTION_REQUEST_DISCOVERABLE)
      .putExtra(BluetoothAdapter.EXTRA_DISCOVERABLE_DURATION, input)

  // On success the result code is the duration, not RESULT_OK.
  override fun parseResult(input: Int, resultCode: Int, intent: Intent?): Boolean =
    resultCode != Activity.RESULT_CANCELED
}
