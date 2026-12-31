package com.jeremylaby.airmouse.hid.bluetooth

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothClass
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Build
import com.jeremylaby.airmouse.hid.errors.BluetoothOffException
import com.jeremylaby.airmouse.hid.errors.MissingPermissionsException
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.flow.filter
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.mapNotNull

private val HOST_CLASSES = setOf(
  BluetoothClass.Device.Major.COMPUTER,
  BluetoothClass.Device.Major.UNCATEGORIZED,
)

// The phone's Bluetooth adapter: is it ready to use, and which hosts is it paired with.
@SuppressLint("MissingPermission")
internal class PhoneBluetooth private constructor(
  private val context: Context,
  private val adapter: BluetoothAdapter,
) {
  val isOn: Boolean get() = adapter.isEnabled

  fun requireReady() {
    val missing = missingPermissions()
    if (missing.isNotEmpty()) throw MissingPermissionsException(missing)
    if (!isOn) throw BluetoothOffException()
  }

  // Emits true when Bluetooth is turned on and false when it is turned off
  fun powerChanges(): Flow<Boolean> =
    broadcasts(BluetoothAdapter.ACTION_STATE_CHANGED).mapNotNull { intent ->
      when (intent.getIntExtra(BluetoothAdapter.EXTRA_STATE, BluetoothAdapter.ERROR)) {
        BluetoothAdapter.STATE_ON -> true
        BluetoothAdapter.STATE_OFF -> false
        else -> null
      }
    }

  // Emits when a device was paired or unpaired
  fun bondChanges(): Flow<Unit> =
    broadcasts(BluetoothDevice.ACTION_BOND_STATE_CHANGED)
      .filter { it.getIntExtra(BluetoothDevice.EXTRA_BOND_STATE, BluetoothDevice.ERROR) != BluetoothDevice.BOND_BONDING }
      .map {}

  // Leaves out headphones, watches etc.
  fun bondedHosts(): List<BluetoothDevice> =
    bondedDevices().filter { it.bluetoothClass == null || it.bluetoothClass.majorDeviceClass in HOST_CLASSES }

  fun bondedDevice(address: String): BluetoothDevice? =
    bondedDevices().find { it.address == address }

  fun remoteDevice(address: String): BluetoothDevice = adapter.getRemoteDevice(address)

  fun requestProxy(profile: Int, listener: BluetoothProfile.ServiceListener): Boolean =
    adapter.getProfileProxy(context, listener, profile)

  fun closeProxy(profile: Int, proxy: BluetoothProfile) = adapter.closeProfileProxy(profile, proxy)

  private fun broadcasts(action: String): Flow<Intent> = callbackFlow {
    val receiver = object : BroadcastReceiver() {
      override fun onReceive(context: Context, intent: Intent) {
        trySend(intent)
      }
    }
    context.registerReceiver(receiver, IntentFilter(action))
    awaitClose { context.unregisterReceiver(receiver) }
  }

  private fun bondedDevices(): Set<BluetoothDevice> =
    if (missingPermissions().isEmpty()) adapter.bondedDevices.orEmpty() else emptySet()

  private fun missingPermissions(): List<String> {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return emptyList()
    return listOf(Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.BLUETOOTH_ADVERTISE)
      .filter { context.checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }
  }

  companion object {
    // null when the phone has no Bluetooth
    fun of(context: Context): PhoneBluetooth? {
      val adapter = context.getSystemService(BluetoothManager::class.java)?.adapter ?: return null
      return PhoneBluetooth(context, adapter)
    }
  }
}
