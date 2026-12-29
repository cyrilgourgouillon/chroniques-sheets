import { endConcentration } from '@/shared/sheet/model/concentration';
import type { SheetData } from '@/shared/sheet/types';
import { recoverClassFeatureUses } from '../../../shared/sheet/model/classFeatureUsage';
import { usesPactMagic } from '../../magic/model/spellSlots';
import { exhaustionLevel, withExhaustion } from './conditions';
import { DEATH_SAVE_FIELDS } from './deathSaves';
import { afterTheFight } from './turn';

/** What the history knows a rest by. */
const REST_ACTIONS = { short: 'short-rest', long: 'long-rest' } as const;
type Rest = keyof typeof REST_ACTIONS;

export const restAction = (rest: Rest) => REST_ACTIONS[rest];

/** The rest behind a change of the sheet, when it is one. */
export const restOf = (mergeKey: string | null | undefined) => (Object.keys(REST_ACTIONS) as Rest[]).find((rest) => mergeKey === `action:${REST_ACTIONS[rest]}`) ?? null;

const clearFields = (data: SheetData, keys: string[]): SheetData => {
  const next = { ...data };
  keys.forEach((key: string) => delete next[key]);
  return next;
};

const spellSlotFields = (data: SheetData) => Object.keys(data).filter((field) => /^emplacement_sort_\d+_\d+$/.test(field));

/**
 * Short rest: the character is back on their feet, and warlocks recover their
 * pact slots. What was counted in rounds is over. Other class recovery (such as Arcane Recovery) stays manual.
 */
export const afterShortRest = (data: SheetData) => clearFields(recoverClassFeatureUses(afterTheFight(data), 'court'), [
  ...DEATH_SAVE_FIELDS,
  ...(usesPactMagic(data) ? spellSlotFields(data) : []),
]);

/**
 * Long rest: restore hit dice and spell slots, with full hit points and no temporary ones.
 * Every hit die comes back, as in the 2024 rules (the 2014 rules only gave back half).
 * One level of exhaustion goes, and nobody concentrates while asleep.
 */
export const afterLongRest = (data: SheetData): SheetData => ({
  ...clearFields(
    recoverClassFeatureUses(endConcentration(withExhaustion(afterTheFight(data), exhaustionLevel(data) - 1)), 'long'),
    [...DEATH_SAVE_FIELDS, ...spellSlotFields(data), 'points_vie_temp'],
  ),
  points_vie_actuel: data.points_vie_max || '',
  des_vie: data.des_vie_max || '',
});
