import { formatModifier } from '@/features/character/model';
import { fieldText } from '@/shared/sheet/fieldText';

export const textOr = (value: unknown, fallback = '—') => fieldText(value).trim() || fallback;

/** A typed value wins over the computed one, even when it is not a number. */
export const modifierOr = (value: unknown, computed: number) => {
  const typed = fieldText(value).trim();
  if (!typed) return formatModifier(computed);
  return Number.isFinite(Number(typed)) ? formatModifier(Number(typed)) : typed;
};
