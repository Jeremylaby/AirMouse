import type { CursorConfig } from '@/features/cursor/config';

type KeysOfType<T, V> = {
  [K in keyof T]: T[K] extends V ? K : never;
}[keyof T];
type NumberKey = KeysOfType<CursorConfig, number>;
type BoolKey = KeysOfType<CursorConfig, boolean>;

export const numberFields: {
  key: NumberKey;
  label: string;
  valid: (n: number, config: CursorConfig) => boolean;
}[] = [
  { key: 'sensitivity', label: 'Sensitivity (> 0)', valid: (n) => n > 0 },
  { key: 'deadzone', label: 'Deadzone (>= 0)', valid: (n) => n >= 0 },
  {
    key: 'smoothing',
    label: 'Smoothing (0 to 0.99)',
    valid: (n) => n >= 0 && n <= 0.99,
  },
  {
    key: 'flickMinSpeed',
    label: 'Flick min speed, deg/s (> rest speed)',
    valid: (n, c) => n > c.flickRestSpeed,
  },
  {
    key: 'flickMaxDeg',
    label: 'Flick max angle, deg (> 0)',
    valid: (n) => n > 0,
  },
  { key: 'flickMaxMs', label: 'Flick max time, ms (> 0)', valid: (n) => n > 0 },
  {
    key: 'flickRestSpeed',
    label: 'Flick rest speed, deg/s (> 0, < min speed)',
    valid: (n, c) => n > 0 && n < c.flickMinSpeed,
  },
  {
    key: 'flickCalmMs',
    label: 'Flick calm before, ms (>= 0)',
    valid: (n) => n >= 0,
  },
  {
    key: 'flickCalmDeg',
    label: 'Flick calm max turn, deg (> 0)',
    valid: (n) => n > 0,
  },
  {
    key: 'flickReturnRatio',
    label: 'Flick return swallowed, x flick angle (>= 0)',
    valid: (n) => n >= 0,
  },
  {
    key: 'flickReturnTimeFactor',
    label: 'Flick hold/return time, x flick time (>= 0)',
    valid: (n) => n >= 0,
  },
  {
    key: 'flickPauseMs',
    label: 'Flick pause in return, ms (>= 0)',
    valid: (n) => n >= 0,
  },
];

export const boolFields: { key: BoolKey; label: string }[] = [
  { key: 'invertX', label: 'Invert X' },
  { key: 'invertY', label: 'Invert Y' },
  { key: 'freezeWhenBusy', label: 'Freeze when busy' },
  { key: 'flickFilter', label: 'Ignore return after flick' },
];
