import type { TranslationKey } from '@/shared/i18n';
import { fieldInteger } from '@/shared/sheet/fieldText';
import { endConcentration } from '@/shared/sheet/model/concentration';
import { withRounds } from '@/shared/sheet/model/durations';
import type { SheetData } from '@/shared/sheet/types';

const CONDITIONS_FIELD = 'etats';
const EXHAUSTION_FIELD = 'epuisement';
export const MAX_EXHAUSTION = 6;

/** What can befall a character, with what it changes. Exhaustion has levels: it is counted apart. */
export const CONDITIONS = [
  { value: 'prone', labelKey: 'prone', effectKey: 'proneEffect' },
  { value: 'grappled', labelKey: 'grappled', effectKey: 'grappledEffect' },
  { value: 'deafened', labelKey: 'deafened', effectKey: 'deafenedEffect' },
  { value: 'blinded', labelKey: 'blinded', effectKey: 'blindedEffect' },
  { value: 'charmed', labelKey: 'charmed', effectKey: 'charmedEffect' },
  { value: 'frightened', labelKey: 'frightened', effectKey: 'frightenedEffect' },
  { value: 'poisoned', labelKey: 'poisoned', effectKey: 'poisonedEffect' },
  { value: 'restrained', labelKey: 'restrained', effectKey: 'restrainedEffect' },
  { value: 'stunned', labelKey: 'stunned', effectKey: 'stunnedEffect' },
  { value: 'incapacitated', labelKey: 'incapacitated', effectKey: 'incapacitatedEffect' },
  { value: 'unconscious', labelKey: 'unconscious', effectKey: 'unconsciousEffect' },
  { value: 'invisible', labelKey: 'invisible', effectKey: 'invisibleEffect' },
  { value: 'paralyzed', labelKey: 'paralyzed', effectKey: 'paralyzedEffect' },
  { value: 'petrified', labelKey: 'petrified', effectKey: 'petrifiedEffect' },
] as const satisfies readonly { value: string; labelKey: TranslationKey; effectKey: TranslationKey }[];

export type Condition = (typeof CONDITIONS)[number];
export type ConditionName = Condition['value'];

/** Nobody concentrates without being able to act. */
const STOPS_CONCENTRATION: readonly ConditionName[] = ['incapacitated', 'paralyzed', 'petrified', 'stunned', 'unconscious'];

/** Those of the character, always in the same order, whatever the file holds. */
export function activeConditions(data: SheetData): Condition[] {
  const names: unknown = data[CONDITIONS_FIELD];
  return Array.isArray(names) ? CONDITIONS.filter(({ value }) => names.includes(value)) : [];
}

export const hasCondition = (data: SheetData, name: ConditionName) => activeConditions(data).some(({ value }) => value === name);

export function withCondition(data: SheetData, name: ConditionName, isActive: boolean): SheetData {
  if (hasCondition(data, name) === isActive) return data;
  const { [CONDITIONS_FIELD]: old, ...others } = data;
  const names = CONDITIONS.map(({ value }) => value).filter((value) => (value === name ? isActive : hasCondition(data, value)));
  const next = withRounds(names.length ? { ...data, [CONDITIONS_FIELD]: names } : others, name, null);
  return isActive && STOPS_CONCENTRATION.includes(name) ? endConcentration(next) : next;
}

export const exhaustionLevel = (data: SheetData) => Math.min(MAX_EXHAUSTION, Math.max(0, fieldInteger(data[EXHAUSTION_FIELD]) || 0));

export function withExhaustion(data: SheetData, level: number): SheetData {
  const { [EXHAUSTION_FIELD]: old, ...others } = data;
  const next = Math.min(MAX_EXHAUSTION, Math.max(0, level));
  return next ? { ...data, [EXHAUSTION_FIELD]: String(next) } : others;
}
