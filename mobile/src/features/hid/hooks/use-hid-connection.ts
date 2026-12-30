import type { EventEmitter } from 'expo';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

import { hidModule } from '@/features/hid/hid-module';
import type { HidProblem } from '@/features/hid/hid-problem';
import { HidRegistration } from '@/features/hid/hid-registration';
import type { HidConnection, HidHost } from '@/features/hid/types';

type ConnectionEvents = {
  onConnectionChange: (connection: HidConnection) => void;
};

type HidStatus = 'starting' | 'ready' | HidProblem;

// the type of hidModule extends the NativeModule constructor, not its instance,
// so it has no addListener
const connectionEvents =
  hidModule as unknown as EventEmitter<ConnectionEvents> | null;

// one for the app, so leaving and coming back quickly stays in order
const registration = new HidRegistration(hidModule);

export function useHidConnection() {
  const [status, setStatus] = useState<HidStatus>('starting');
  const [connection, setConnection] = useState<HidConnection>({
    state: 'disconnected',
  });
  const [hosts, setHosts] = useState<HidHost[]>([]);

  const refresh = useCallback(() => {
    if (!hidModule) return;
    setConnection(hidModule.connection());
    setHosts(hidModule.bondedHosts());
  }, []);

  const open = useCallback(async () => {
    const result = await registration.open();
    if (result !== 'closed') setStatus(result);
  }, []);

  const close = useCallback(() => {
    registration.close();
    setStatus('starting');
  }, []);

  useFocusEffect(
    useCallback(() => {
      void open();
      return close;
    }, [open, close]),
  );

  useFocusEffect(
    useCallback(() => {
      if (status !== 'ready') return;
      const connectionSub = connectionEvents?.addListener(
        'onConnectionChange',
        refresh,
      );
      const appStateSub = AppState.addEventListener('change', (state) => {
        if (state === 'active') refresh();
      });
      refresh();
      return () => {
        connectionSub?.remove();
        appStateSub.remove();
      };
    }, [status, refresh]),
  );

  const retry = useCallback(() => {
    close();
    void open();
  }, [close, open]);

  const startPairing = useCallback(async () => {
    try {
      await hidModule?.startPairing();
      refresh();
    } catch {
      setStatus('startFailed');
    }
  }, [refresh]);

  const connect = useCallback(
    (address: string) => hidModule?.connect(address),
    [],
  );

  const disconnect = useCallback(() => hidModule?.disconnect(), []);

  return {
    status,
    connection,
    hosts,
    retry,
    startPairing,
    connect,
    disconnect,
  };
}
