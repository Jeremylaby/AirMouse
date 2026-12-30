import { hidProblemOf } from '@/features/hid/hid-problem';

function codedError(code: string) {
  return Object.assign(new Error(code), { code });
}

test.each([
  ['ERR_HID_NOT_SUPPORTED', 'unsupported'],
  ['ERR_MISSING_PERMISSIONS', 'permissionDenied'],
  ['ERR_BLUETOOTH_OFF', 'bluetoothOff'],
  ['ERR_HID_UNAVAILABLE', 'unavailable'],
  ['ERR_HID_REGISTRATION', 'registrationRefused'],
  ['ERR_SOMETHING_NEW', 'unknown'],
])('%s is shown as %s', (code, problem) => {
  expect(hidProblemOf(codedError(code))).toBe(problem);
});

test('an error without a code is unknown', () => {
  expect(hidProblemOf(new Error('no code'))).toBe('unknown');
  expect(hidProblemOf('text')).toBe('unknown');
});

test('a stop during the start is not a problem', () => {
  expect(hidProblemOf(codedError('ERR_HID_STOPPED'))).toBeNull();
});
