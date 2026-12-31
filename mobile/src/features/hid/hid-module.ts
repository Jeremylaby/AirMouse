import { requireOptionalNativeModule, NativeModule } from 'expo';

import type { HidConnection, HidError, HidHost } from '@/features/hid/types';
import type { HostOutput, KeyCombo, MouseCommand } from '@/shared/host/types';

type HidModuleEvents = {
  onConnectionChange: (connection: HidConnection) => void;
  // A host was paired or unpaired
  onHostsChange: () => void;
  // code: why the registration failed after start(), null once it works (again)
  onRegistrationChange: (change: { code: string | null }) => void;
  // An unexpected error the native side recovered from
  onError: (error: HidError) => void;
};

// Implemented in native/js/HidModule.kt
declare class HidModule
  extends NativeModule<HidModuleEvents>
  implements HostOutput
{
  // Never throw. Dropped while no host is connected or HID is not started.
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
  // Never throws. Errors come as onError with operation 'connection':
  // ERR_HID_NOT_SUPPORTED, ERR_HID_STOPPED (start() not called yet, or stopped),
  // ERR_HOST_NOT_PAIRED (nothing else changes; onHostsChange follows to refresh the list).
  connect(address: string): void;
  disconnect(): void;
}

// null on iOS
export const hidModule = requireOptionalNativeModule<HidModule>('HidModule');
