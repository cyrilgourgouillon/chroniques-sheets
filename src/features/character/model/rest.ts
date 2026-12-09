import { range } from '../../../shared/utils/range';
import { recoverClassFeatureUses } from '../../../shared/sheet/model/classFeatureUsage';
import { usesPactMagic } from '../../magic/model/spellSlots';

const DEATH_SAVE_GROUPS = ['mort_succes', 'mort_echecs'];
const DEATH_SAVE_BOXES = 3;

const clearFields = (data, keys) => {
  const next = { ...data };
  keys.forEach((key) => delete next[key]);
  return next;
};

const deathSaveFields = DEATH_SAVE_GROUPS.flatMap((group) => range(DEATH_SAVE_BOXES).map((index) => `${group}_${index + 1}`));

const spellSlotFields = (data) => Object.keys(data).filter((field) => /^emplacement_sort_\d+_\d+$/.test(field));

/**
 * Short rest: the character is back on their feet, and warlocks recover their
 * pact slots. Other class recovery (such as Arcane Recovery) stays manual.
 */
export const afterShortRest = (data) => clearFields(recoverClassFeatureUses(data, 'court'), [
  ...deathSaveFields,
  ...(usesPactMagic(data) ? spellSlotFields(data) : []),
]);

/**
 * Long rest: restore hit dice and spell slots, with full hit points and no temporary ones.
 * Every hit die comes back, as in the 2024 rules (the 2014 rules only gave back half).
 */
export const afterLongRest = (data) => ({
  ...clearFields(recoverClassFeatureUses(data, 'long'), [...deathSaveFields, ...spellSlotFields(data), 'points_vie_temp']),
  points_vie_actuel: data.points_vie_max || '',
  des_vie: data.des_vie_max || '',
});
