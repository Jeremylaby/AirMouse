export type HidProblem = 'unsupported' | 'permissionDenied' | 'startFailed';

export const hidProblemMessages: Record<HidProblem, string> = {
  unsupported: 'This phone cannot work as a Bluetooth mouse.',
  permissionDenied:
    'AirMouse needs the Nearby devices permission. If Android does not ask again, allow it in the system settings.',
  startFailed:
    'Could not start the Bluetooth mouse. Check that Bluetooth is on.',
};
