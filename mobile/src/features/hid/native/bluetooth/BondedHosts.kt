package com.jeremylaby.airmouse.hid.bluetooth

import android.annotation.SuppressLint
import android.bluetooth.BluetoothClass
import android.bluetooth.BluetoothDevice
import com.jeremylaby.airmouse.hid.remote.HidHost
import com.jeremylaby.airmouse.hid.remote.PairedHosts
import kotlinx.coroutines.flow.Flow

private val HOST_CLASSES = setOf(
  BluetoothClass.Device.Major.COMPUTER,
  BluetoothClass.Device.Major.UNCATEGORIZED,
)

// The devices Android has bonded with, as hosts.
@SuppressLint("MissingPermission")
internal class BondedHosts(private val bluetooth: PhoneBluetooth) : PairedHosts {
  // Leaves out headphones, watches etc.
  override fun all(): List<HidHost> =
    bluetooth.bondedDevices().filter(::isHostClass).map { it.toHidHost() }

  override fun find(address: String): HidHost? =
    bluetooth.bondedDevices().find { it.address == address }?.toHidHost()

  override fun isPaired(host: HidHost): Boolean =
    bluetooth.remoteDevice(host.address).bondState != BluetoothDevice.BOND_NONE

  override fun changes(): Flow<Unit> = bluetooth.bondChanges()

  private fun isHostClass(device: BluetoothDevice) =
    device.bluetoothClass == null || device.bluetoothClass.majorDeviceClass in HOST_CLASSES
}
