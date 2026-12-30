package com.jeremylaby.airmouse.hid

import android.os.Build
import expo.modules.kotlin.activityresult.AppContextActivityResultLauncher
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.launch

private const val CONNECTION_EVENT = "onConnectionChange"
private const val PAIRING_SECONDS = 60

// Expo bridge, see hid-module.ts for the JS side.
class HidModule : Module() {
  // null when the phone cannot act as a HID device
  private var device: HidComboDevice? = null
  private lateinit var discoverableLauncher: AppContextActivityResultLauncher<Int, Boolean>

  override fun definition() = ModuleDefinition {
    Events(CONNECTION_EVENT)

    RegisterActivityContracts {
      discoverableLauncher = registerForActivityResult(DiscoverableContract())
    }

    OnCreate { device = createDevice() }
    OnDestroy { device?.destroy() }
    OnActivityEntersForeground { device?.onForeground() }
    OnActivityEntersBackground { device?.onBackground() }

    Function("isSupported") { device != null }

    AsyncFunction("start") Coroutine { -> requireDevice().start() }
    // On the queue of async functions, so it cannot overtake an earlier start
    Function("stop") {
      appContext.modulesQueue.launch { device?.stop() }
      Unit
    }

    Function("connection") { (device?.connection ?: HidConnection.Disconnected).toMap() }
    Function("bondedHosts") { device?.bondedHosts().orEmpty().map { it.toMap() } }

    AsyncFunction("startPairing") Coroutine { ->
      val device = requireDevice()
      val accepted = discoverableLauncher.launch(PAIRING_SECONDS)
      if (accepted) device.openPairing(PAIRING_SECONDS)
      accepted
    }
    Function("connect") { address: String -> device?.connect(address) }
    Function("disconnect") { device?.disconnect() }

    Function("sendMouse") { command: MouseCommand -> device?.sendMouse(command) }
    Function("sendKeys") { keys: KeyCombo -> device?.sendKeys(keys) }
  }

  private fun createDevice(): HidComboDevice? {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return null
    val context = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()
    val bluetooth = PhoneBluetooth.of(context) ?: return null
    return HidComboDevice(bluetooth) { sendEvent(CONNECTION_EVENT, it.toMap()) }
  }

  private fun requireDevice() = device ?: throw HidNotSupportedException()
}
