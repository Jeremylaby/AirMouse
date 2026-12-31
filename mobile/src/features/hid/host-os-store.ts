import { File, Paths } from 'expo-file-system';

import type { HostOs } from '@/shared/host/types';

type OsByAddress = Record<string, HostOs>;

function isHostOs(value: unknown): value is HostOs {
  return value === 'macos' || value === 'windows';
}

function parseOsByAddress(json: string): OsByAddress {
  const parsed: unknown = JSON.parse(json);
  if (typeof parsed !== 'object' || parsed === null) return {};
  return Object.fromEntries(
    Object.entries(parsed).filter((entry): entry is [string, HostOs] =>
      isHostOs(entry[1]),
    ),
  );
}

// Remembers the OS of each host by its MAC address.
export class HostOsStore {
  private readonly file = new File(Paths.document, 'host-os.json');
  private cache: OsByAddress | null = null;

  get(address: string): HostOs | null {
    return this.load()[address] ?? null;
  }

  set(address: string, os: HostOs): void {
    this.cache = { ...this.load(), [address]: os };
    try {
      this.file.writeSync(JSON.stringify(this.cache));
    } catch {
      // still known until the app closes, then the user is asked again
    }
  }

  private load(): OsByAddress {
    this.cache ??= this.read();
    return this.cache;
  }

  private read(): OsByAddress {
    try {
      return this.file.exists ? parseOsByAddress(this.file.textSync()) : {};
    } catch {
      return {};
    }
  }
}
