import type { HostAction } from '@/features/actions/types';
import type { HostOs, KeyCombo } from '@/shared/host/types';

export class ShortcutResolver {
  // null until the user picks the OS of a new host
  setHostOs(os: HostOs | null): void {
    throw new Error('Not implemented');
  }

  resolve(action: HostAction): KeyCombo | null {
    throw new Error('Not implemented');
  }
}
