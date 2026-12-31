import type { CursorConfig } from '@/features/cursor/config';

type KeysOfType<T, V> = {
  [K in keyof T]: T[K] extends V ? K : never;
}[keyof T];
type NumberKey = KeysOfType<CursorConfig, number>;
type BoolKey = KeysOfType<CursorConfig, boolean>;

export const numberFields: {
  key: NumberKey;
  label: string;
  valid: (n: number) => boolean;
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
    label: 'Flick min speed, deg/s (> 0)',
    valid: (n) => n > 0,
  },
  {
    key: 'flickMaxDeg',
    label: 'Flick max angle, deg (> 0)',
    valid: (n) => n > 0,
  },
  { key: 'flickMaxMs', label: 'Flick max time, ms (> 0)', valid: (n) => n > 0 },
  {
    key: 'flickRestSpeed',
    label: 'Flick rest speed, deg/s (> 0)',
    valid: (n) => n > 0,
  },
  {
    key: 'flickReturnRatio',
    label: 'Flick return swallowed (>= 0)',
    valid: (n) => n >= 0,
  },
  {
    key: 'flickReturnTimeFactor',
    label: 'Flick return time factor (>= 0)',
    valid: (n) => n >= 0,
  },
  {
    key: 'flickPauseMs',
    label: 'Flick pause, ms (>= 0)',
    valid: (n) => n >= 0,
  },
];

export const boolFields: { key: BoolKey; label: string }[] = [
  { key: 'invertX', label: 'Invert X' },
  { key: 'invertY', label: 'Invert Y' },
  { key: 'freezeWhenBusy', label: 'Freeze when busy' },
  { key: 'flickFilter', label: 'Ignore return after flick' },
];
