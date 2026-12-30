export type HidProblem =
  | 'unsupported'
  | 'permissionDenied'
  | 'bluetoothOff'
  | 'unavailable'
  | 'registrationRefused'
  | 'unknown';

export const hidProblemMessages: Record<HidProblem, string> = {
  unsupported: 'This phone cannot work as a Bluetooth mouse.',
  permissionDenied:
    'AirMouse needs the Nearby devices permission. If Android does not ask again, allow it in the system settings.',
  bluetoothOff: 'Bluetooth is off. Turn it on and try again.',
  unavailable:
    'The Bluetooth mouse service of this phone does not respond. Turn Bluetooth off and on, then try again.',
  registrationRefused:
    'Android refused to start the Bluetooth mouse. Close other apps that use the phone as a mouse or keyboard, then try again.',
  unknown: 'Something went wrong with the Bluetooth mouse.',
};

// codes of native/HidExceptions.kt
const problemByCode = new Map<unknown, HidProblem>([
  ['ERR_HID_NOT_SUPPORTED', 'unsupported'],
  ['ERR_MISSING_PERMISSIONS', 'permissionDenied'],
  ['ERR_BLUETOOTH_OFF', 'bluetoothOff'],
  ['ERR_HID_UNAVAILABLE', 'unavailable'],
  ['ERR_HID_REGISTRATION', 'registrationRefused'],
]);

function errorCode(error: unknown): unknown {
  if (typeof error !== 'object' || error === null) return undefined;
  return 'code' in error ? error.code : undefined;
}

// null: stopped on purpose, nothing to show
export function hidProblemOf(error: unknown): HidProblem | null {
  const code = errorCode(error);
  if (code === 'ERR_HID_STOPPED') return null;
  return problemByCode.get(code) ?? 'unknown';
}
