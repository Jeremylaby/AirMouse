import { useCallback, useState } from 'react';

import { HostOsStore } from '@/features/hid/host-os-store';
import type { HostOs } from '@/shared/host/types';

const store = new HostOsStore();

// "Not now" holds until the app closes
const dismissedAddresses = new Set<string>();

export function useHostOs(address: string) {
  const [os, setOs] = useState(() => store.get(address));
  const [picking, setPicking] = useState(
    os === null && !dismissedAddresses.has(address),
  );

  const startPicking = useCallback(() => setPicking(true), []);
  const stopPicking = useCallback(() => {
    dismissedAddresses.add(address);
    setPicking(false);
  }, [address]);

  const pickOs = useCallback(
    (picked: HostOs) => {
      store.set(address, picked);
      setOs(picked);
      setPicking(false);
    },
    [address],
  );

  return { os, picking, startPicking, stopPicking, pickOs };
}
