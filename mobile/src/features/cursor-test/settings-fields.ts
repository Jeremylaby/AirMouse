type NumberKey = 'sensitivity' | 'deadzone' | 'smoothing';
type BoolKey = 'invertX' | 'invertY' | 'freezeWhenBusy';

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
