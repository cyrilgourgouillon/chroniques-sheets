import { findAbility } from '@/shared/sheet/abilities';
import type { SheetData } from '@/shared/sheet/types';
import { normalized } from '../../../shared/utils/normalized';
import { abilityModifier, characterLevel, proficiencyBonus } from '../../character/model/characterMath';

/** `{{dex}}`, alone between the signs of an expression: `2{{dex}}` would read as a number. */
const REFERENCE = /(^|[+-])(\s*)\{\{\s*([^{}]+?)\s*\}\}(?=\s*(?:[+-]|$))/g;
const SHORTEST_NAME = 3;

/** What else than an ability can be named, in both languages, with the usual abbreviations. */
const OTHER_VALUES: { names: string[]; read: (data: SheetData) => number }[] = [
  { names: ['maitrise', 'proficiency', 'bm', 'pb'], read: proficiencyBonus },
  { names: ['niveau', 'level', 'lvl'], read: characterLevel },
];

export const hasSheetReference = (expression: string) => /\{\{[^{}]*\}\}/.test(expression);

function readValue(name: string, data: SheetData) {
  const ability = findAbility(name);
  if (ability) return abilityModifier(data[ability.key]);
  const start = normalized(name).trim();
  return OTHER_VALUES.find(({ names }) => names.some((full) => full === start || (start.length >= SHORTEST_NAME && full.startsWith(start))))?.read(data);
}

/**
 * The expression with today's numbers: `1d8+{{dex}}` becomes `1d8+3`. An unknown name is left as
 * typed, for the reader of the expression to refuse it.
 */
export const withSheetValues = (expression: string, data: SheetData) => expression.trim().replace(
  REFERENCE,
  (typed: string, sign: string, space: string, name: string, position: number) => {
    const found = readValue(name, data);
    if (found === undefined) return typed;
    const value = sign === '-' ? -found : found;
    if (!value) return position > 0 ? '' : '0';
    if (!sign) return String(value);
    return `${value < 0 ? '-' : '+'}${space}${Math.abs(value)}`;
  },
).trim();
