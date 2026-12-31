export type HidHost = { address: string; name: string };

// timeout: the host did not answer the connect in time
export type HidDisconnectReason = 'timeout';

export type HidConnection =
  | { state: 'disconnected'; reason?: HidDisconnectReason }
  | { state: 'connecting' | 'connected'; host: HidHost };
