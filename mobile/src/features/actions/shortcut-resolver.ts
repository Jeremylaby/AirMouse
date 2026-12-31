import { shortcutConfig } from '@/features/actions/shortcut-config';
import type { HostAction } from '@/features/actions/types';
import type { HostOs, KeyCombo } from '@/shared/host/types';

export class ShortcutResolver {
  private hostOs: HostOs | null = null;

  // null until the user picks the OS of a new host
  setHostOs(os: HostOs | null): void {
    this.hostOs = os;
  }

  resolve(action: HostAction): KeyCombo | null {
    return this.hostOs && shortcutConfig[this.hostOs][action];
  }
}
