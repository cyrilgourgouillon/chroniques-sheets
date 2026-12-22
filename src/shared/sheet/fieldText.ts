/**
 * Text of a sheet field. Imported sheets may hold numbers or objects where a string is
 * expected: numbers are kept, anything else that is not text becomes empty.
 */
export function fieldText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

/** Leading whole number of a field, or NaN. */
export const fieldInteger = (value: unknown) => Number.parseInt(fieldText(value), 10);
