import { HidRegistration } from '@/features/hid/hid-registration';

const mockRequestPermissions = jest.fn<Promise<boolean>, []>();

jest.mock('@/features/hid/bluetooth-permissions', () => ({
  requestBluetoothPermissions: () => mockRequestPermissions(),
}));

function codedError(code: string) {
  return Object.assign(new Error(code), { code });
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

function fakeModule() {
  const calls: string[] = [];
  const pendingStarts: (() => void)[] = [];
  return {
    calls,
    finishStart: () => pendingStarts.shift()?.(),
    isSupported: () => true,
    start: jest.fn(() => {
      calls.push('start');
      return new Promise<void>((resolve) => pendingStarts.push(resolve));
    }),
    stop: () => {
      calls.push('stop');
    },
  };
}

beforeEach(() => mockRequestPermissions.mockResolvedValue(true));

test('reports why it cannot start', async () => {
  expect(await new HidRegistration(null).open()).toBe('unsupported');

  const module = fakeModule();
  mockRequestPermissions.mockResolvedValueOnce(false);
  expect(await new HidRegistration(module).open()).toBe('permissionDenied');

  module.start.mockRejectedValueOnce(codedError('ERR_BLUETOOTH_OFF'));
  expect(await new HidRegistration(module).open()).toBe('bluetoothOff');
});

test('can be opened again after a failed start', async () => {
  const module = fakeModule();
  const registration = new HidRegistration(module);
  module.start.mockRejectedValueOnce(codedError('ERR_BLUETOOTH_OFF'));
  await registration.open();

  registration.close();
  const opened = registration.open();
  await flush();
  module.finishStart();
  expect(await opened).toBe('ready');
});

test('closing during the start stops it once it is done', async () => {
  const module = fakeModule();
  const registration = new HidRegistration(module);
  const opened = registration.open();
  await flush();
  registration.close();
  await flush();
  expect(module.calls).toEqual(['start']);

  module.finishStart();
  expect(await opened).toBe('closed');
  await flush();
  expect(module.calls).toEqual(['start', 'stop']);
});

test('closing during the permission dialog does not start', async () => {
  const module = fakeModule();
  const registration = new HidRegistration(module);
  const opened = registration.open();
  registration.close();
  expect(await opened).toBe('closed');
  expect(module.start).not.toHaveBeenCalled();
});

test('coming back during a slow start starts again after the stop', async () => {
  const module = fakeModule();
  const registration = new HidRegistration(module);
  const first = registration.open();
  await flush();
  registration.close();
  const second = registration.open();
  await flush();
  module.finishStart();
  expect(await first).toBe('closed');
  await flush();
  module.finishStart();
  expect(await second).toBe('ready');
  expect(module.calls).toEqual(['start', 'stop', 'start']);
});
