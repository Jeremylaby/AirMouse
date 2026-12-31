export type HidHost = { address: string; name: string };

// timeout: the host did not answer the connect in time
// error: an unexpected error ended it, see the onError event
export type HidDisconnectReason = 'timeout' | 'error';

export type HidConnection =
  | { state: 'disconnected'; reason?: HidDisconnectReason }
  | { state: 'connecting' | 'connected'; host: HidHost };

// What the phone was doing when an unexpected error happened
export type HidOperation =
  'pairing' | 'connection' | 'registration' | 'report' | 'internal';

// code is ERR_HID_INTERNAL, except for the connect() errors (see hid-module.ts).
// Recovery from ERR_HID_INTERNAL by operation:
// pairing – pairing closed, no host picked; connection, internal – disconnected (reason 'error');
// registration – onRegistrationChange gets ERR_HID_INTERNAL too, retry with stop() and start();
// report – that report was dropped, sending goes on (sent once per connection).
export type HidError = {
  code: string;
  operation: HidOperation;
  message: string;
};
