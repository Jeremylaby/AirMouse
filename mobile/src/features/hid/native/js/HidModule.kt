package com.jeremylaby.airmouse.hid.js

import android.os.Build
import androidx.annotation.RequiresApi
import com.jeremylaby.airmouse.hid.HidComboDevice
import com.jeremylaby.airmouse.hid.bluetooth.BluetoothHidTransport
import com.jeremylaby.airmouse.hid.bluetooth.BondedHosts
import com.jeremylaby.airmouse.hid.bluetooth.DiscoverableContract
import com.jeremylaby.airmouse.hid.bluetooth.PhoneBluetooth
import com.jeremylaby.airmouse.hid.commands.KeyCombo
import com.jeremylaby.airmouse.hid.commands.MouseCommand
import com.jeremylaby.airmouse.hid.connection.HidConnection
import com.jeremylaby.airmouse.hid.errors.HidErrors
import com.jeremylaby.airmouse.hid.errors.HidNotSupportedException
import com.jeremylaby.airmouse.hid.errors.HidOperation
import com.jeremylaby.airmouse.hid.events.HidComboDeviceListener
import com.jeremylaby.airmouse.hid.transport.HidTransportFactory
import expo.modules.kotlin.activityresult.AppContextActivityResultLauncher
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.launch

private const val CONNECTION_EVENT = "onConnectionChange"
private const val HOSTS_EVENT = "onHostsChange"
private const val REGISTRATION_EVENT = "onRegistrationChange"
private const val ERROR_EVENT = "onError"
private const val PAIRING_SECONDS = 60

// Expo bridge, see hid-module.ts for the JS side.
class HidModule : Module() {
  // null when the phone cannot act as a HID device
  private var device: HidComboDevice? = null
  private lateinit var discoverableLauncher: AppContextActivityResultLauncher<Int, Boolean>

  override fun definition() = ModuleDefinition {
    Events(CONNECTION_EVENT, HOSTS_EVENT, REGISTRATION_EVENT, ERROR_EVENT)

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

    Function("connection") { (device?.connection ?: HidConnection.Disconnected()).toMap() }
    Function("bondedHosts") { device?.bondedHosts().orEmpty().map { it.toMap() } }

    AsyncFunction("startPairing") Coroutine { ->
      val device = requireDevice()
      val accepted = discoverableLauncher.launch(PAIRING_SECONDS)
      if (accepted) device.openPairing(PAIRING_SECONDS)
      accepted
    }
    // Never throws, see HidComboDevice.connect
    Function("connect") { address: String ->
      val device = device
      if (device == null) {
        HidErrors.catching({ HidErrors.log("Sending an event to JS failed", it) }) {
          sendError(HidNotSupportedException(), HidOperation.CONNECTION)
        }
      } else {
        device.connect(address)
      }
    }
    Function("disconnect") { device?.disconnect() }

    // Never throw: called for every sample. Dropped while no host is connected or HID is not started.
    Function("sendMouse") { command: MouseCommand -> device?.sendMouse(command) }
    Function("sendKeys") { keys: KeyCombo -> device?.sendKeys(keys) }
  }

  private fun createDevice(): HidComboDevice? {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return null
    val context = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()
    val bluetooth = PhoneBluetooth.of(context) ?: return null
    return HidComboDevice(BondedHosts(bluetooth), bluetoothTransports(bluetooth), EventSender())
  }

  @RequiresApi(Build.VERSION_CODES.P)
  private fun bluetoothTransports(bluetooth: PhoneBluetooth) =
    HidTransportFactory { scope, descriptor, listener ->
      BluetoothHidTransport(bluetooth, scope, descriptor, listener)
    }

  private fun requireDevice() = device ?: throw HidNotSupportedException()

  private inner class EventSender : HidComboDeviceListener {
    override fun onConnectionChange(connection: HidConnection) =
      sendEvent(CONNECTION_EVENT, connection.toMap())

    override fun onHostsChange() = sendEvent(HOSTS_EVENT, emptyMap<String, Any?>())

    override fun onRegistrationChange(errorCode: String?) =
      sendEvent(REGISTRATION_EVENT, mapOf("code" to errorCode))

    override fun onError(code: String, operation: HidOperation, message: String) =
      sendError(code, operation, message)
  }

  private fun sendError(error: CodedException, operation: HidOperation) =
    sendError(error.code, operation, error.message.orEmpty())

  private fun sendError(code: String, operation: HidOperation, message: String) {
    sendEvent(ERROR_EVENT, mapOf("code" to code, "operation" to operation.value, "message" to message))
  }
}
