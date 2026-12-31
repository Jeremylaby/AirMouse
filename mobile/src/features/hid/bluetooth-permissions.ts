import { PermissionsAndroid, Platform } from 'react-native';

// Below Android 12 the Bluetooth permissions are granted at install.
const firstApiWithRuntimePermissions = 31;

export async function requestBluetoothPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  if (Platform.Version < firstApiWithRuntimePermissions) return true;
  const { BLUETOOTH_CONNECT, BLUETOOTH_ADVERTISE } =
    PermissionsAndroid.PERMISSIONS;
  const results = await PermissionsAndroid.requestMultiple([
    BLUETOOTH_CONNECT,
    BLUETOOTH_ADVERTISE,
  ]);
  return (
    results[BLUETOOTH_CONNECT] === 'granted' &&
    results[BLUETOOTH_ADVERTISE] === 'granted'
  );
}
