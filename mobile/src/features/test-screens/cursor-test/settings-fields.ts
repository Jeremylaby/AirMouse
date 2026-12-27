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
];

export const boolFields: { key: BoolKey; label: string }[] = [
  { key: 'invertX', label: 'Invert X' },
  { key: 'invertY', label: 'Invert Y' },
  { key: 'freezeWhenBusy', label: 'Freeze when busy' },
];

export function parseNumber(
  text: string,
  valid: (n: number) => boolean,
): number | null {
  const n = Number(text.replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(n) && valid(n) ? n : null;
}

export type FieldStatus = 'valid' | 'invalid';

export function fieldStatus(
  text: string,
  valid: (n: number) => boolean,
): FieldStatus {
  return parseNumber(text, valid) === null ? 'invalid' : 'valid';
}
