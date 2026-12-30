import { requireOptionalNativeModule, type NativeModule } from 'expo';

import type { HidConnection, HidHost } from '@/features/hid/types';
import type { HostOutput } from '@/shared/host/types';

type HidModuleEvents = {
  onConnectionChange: (connection: HidConnection) => void;
};

// Implemented in native/HidModule.kt
interface HidModule extends NativeModule<HidModuleEvents>, HostOutput {
  isSupported(): boolean;
  // Registers the phone as a mouse + keyboard. Needs the Bluetooth permissions.
  start(): Promise<void>;
  stop(): void;
  connection(): HidConnection;
  bondedHosts(): HidHost[];
  // Makes the phone discoverable; the first host that connects meanwhile is picked.
  // Resolves to false when the user declines.
  startPairing(): Promise<boolean>;
  connect(address: string): void;
  disconnect(): void;
}

// null on iOS
export const hidModule = requireOptionalNativeModule<HidModule>('HidModule');
