export function parseNumber(
  text: string,
  valid: (n: number) => boolean,
): number | null {
  const n = Number(text.replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(n) && valid(n) ? n : null;
}

type FieldStatus = 'valid' | 'invalid';

export function fieldStatus(
  text: string,
  valid: (n: number) => boolean,
): FieldStatus {
  return parseNumber(text, valid) === null ? 'invalid' : 'valid';
}
