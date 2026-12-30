import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

import { hidModule } from '@/features/hid/hid-module';
import { hidProblemOf, type HidProblem } from '@/features/hid/hid-problem';
import { HidRegistration } from '@/features/hid/hid-registration';
import type { HidConnection, HidHost } from '@/features/hid/types';

type HidStatus = 'starting' | 'ready' | HidProblem;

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

  const handleRegistration = useCallback(
    ({ code }: { code: string | null }) => {
      const next = code === null ? 'ready' : hidProblemOf({ code });
      if (!next) return;
      // while starting, the result of open() decides
      setStatus((current) => (current === 'starting' ? current : next));
    },
    [],
  );

  useFocusEffect(
    useCallback(() => {
      const subscription = hidModule?.addListener(
        'onRegistrationChange',
        handleRegistration,
      );
      return () => subscription?.remove();
    }, [handleRegistration]),
  );

  useFocusEffect(
    useCallback(() => {
      if (status !== 'ready') return;
      const connectionSub = hidModule?.addListener(
        'onConnectionChange',
        refresh,
      );
      const hostsSub = hidModule?.addListener('onHostsChange', refresh);
      const appStateSub = AppState.addEventListener('change', (state) => {
        if (state === 'active') refresh();
      });
      refresh();
      return () => {
        connectionSub?.remove();
        hostsSub?.remove();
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
    } catch (error) {
      const problem = hidProblemOf(error);
      if (problem) setStatus(problem);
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
