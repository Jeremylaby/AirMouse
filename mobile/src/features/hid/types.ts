export type HidHost = { address: string; name: string };

export type HidConnection =
  | { state: 'disconnected' }
  | { state: 'connecting' | 'connected'; host: HidHost };
