import { HostOsStore } from '@/features/hid/host-os-store';

const mockDisk: { content: string | null; failing: boolean } = {
  content: null,
  failing: false,
};

jest.mock('expo-file-system', () => ({
  Paths: { document: 'document' },
  File: class {
    get exists() {
      return mockDisk.content !== null;
    }
    textSync() {
      return mockDisk.content;
    }
    writeSync(content: string) {
      if (mockDisk.failing) throw new Error('disk full');
      mockDisk.content = content;
    }
  },
}));

const mac = 'AA:BB:CC:DD:EE:01';
const pc = 'AA:BB:CC:DD:EE:02';

beforeEach(() => {
  mockDisk.content = null;
  mockDisk.failing = false;
});

test('missing file: no OS is known', () => {
  expect(new HostOsStore().get(mac)).toBeNull();
});

test('a new store reads what an earlier one saved', () => {
  const store = new HostOsStore();
  store.set(mac, 'macos');
  store.set(pc, 'windows');

  const reopened = new HostOsStore();
  expect(reopened.get(mac)).toBe('macos');
  expect(reopened.get(pc)).toBe('windows');
});

test('the OS of a host can be changed', () => {
  const store = new HostOsStore();
  store.set(mac, 'windows');
  store.set(mac, 'macos');
  expect(new HostOsStore().get(mac)).toBe('macos');
});

test.each(['', '{"AA', 'null', '42', '[]'])(
  'corrupt file %j is treated as empty and can be saved over',
  (content) => {
    mockDisk.content = content;
    const store = new HostOsStore();
    expect(store.get(mac)).toBeNull();
    store.set(mac, 'macos');
    expect(new HostOsStore().get(mac)).toBe('macos');
  },
);

test('unknown OS values are skipped, valid ones stay', () => {
  mockDisk.content = JSON.stringify({ [mac]: 'macos', [pc]: 'beos' });
  const store = new HostOsStore();
  expect(store.get(mac)).toBe('macos');
  expect(store.get(pc)).toBeNull();
});

test('a failed save keeps the OS until the app closes', () => {
  mockDisk.failing = true;
  const store = new HostOsStore();
  store.set(mac, 'macos');
  expect(store.get(mac)).toBe('macos');
});
