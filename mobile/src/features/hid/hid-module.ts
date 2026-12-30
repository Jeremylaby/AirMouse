import { requireOptionalNativeModule, NativeModule } from 'expo';

import type { HidConnection, HidHost } from '@/features/hid/types';
import type { HostOutput, KeyCombo, MouseCommand } from '@/shared/host/types';

type HidModuleEvents = {
  onConnectionChange: (connection: HidConnection) => void;
  // A host was paired or unpaired
  onHostsChange: () => void;
  // code: why the registration failed after start(), null once it works (again)
  onRegistrationChange: (change: { code: string | null }) => void;
};

// Implemented in native/HidModule.kt
declare class HidModule
  extends NativeModule<HidModuleEvents>
  implements HostOutput
{
  sendMouse(command: MouseCommand): void;
  sendKeys(keys: KeyCombo): void;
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
