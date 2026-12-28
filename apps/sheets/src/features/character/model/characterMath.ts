import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';
import { MAX_CHARACTER_LEVEL, MIN_CHARACTER_LEVEL } from '@/shared/sheet/character';
import { SKILLS } from '@/shared/sheet/abilities';

const DEFAULT_ABILITY_SCORE = 10;
const LEVELS_PER_PROFICIENCY_STEP = 4;
const PASSIVE_SCORE_BASE = 10;
const SPELL_SAVE_DC_BASE = 8;

/** Casters differ; INT is only the starting assumption, the sheet lets you change it. */
export const DEFAULT_SPELLCASTING_ABILITY = 'intelligence';

const PERCEPTION_SKILL = SKILLS.find((skill) => skill.key === 'perception')!;

/** Checkbox values are persisted as the strings 'true' / 'false'. */
export const isFlagged = (data: SheetData, name: string) => data[name] === 'true';

/** The number the player typed over a computed one, or `null` when they left it to us. */
const override = (value: unknown) => {
  const parsed = Number(value);
  return value === '' || value === undefined || !Number.isFinite(parsed) ? null : parsed;
};

/** A blank or unreadable score counts as the average 10 rather than showing NaN. */
export const abilityScore = (score: unknown) => {
  const parsed = Number(score);
  return score === '' || score === undefined || score === null || !Number.isFinite(parsed) ? DEFAULT_ABILITY_SCORE : parsed;
};

export const abilityModifier = (score: unknown) => Math.floor((abilityScore(score) - DEFAULT_ABILITY_SCORE) / 2);

export { formatModifier } from '../../../shared/utils/formatModifier';

export const characterLevel = (data: SheetData) => Math.min(MAX_CHARACTER_LEVEL, Math.max(MIN_CHARACTER_LEVEL, Number(data.niveau) || MIN_CHARACTER_LEVEL));

/** +2 from level 1, then one more every four levels. */
export const derivedProficiencyBonus = (data: SheetData) => Math.ceil(characterLevel(data) / LEVELS_PER_PROFICIENCY_STEP) + 1;

export const proficiencyBonus = (data: SheetData) => override(data.bonus_maitrise) ?? derivedProficiencyBonus(data);

export const savingThrowBonus = (data: SheetData, ability: string) => abilityModifier(data[ability]) + (isFlagged(data, `save_${ability}`) ? proficiencyBonus(data) : 0);

/** Expertise / half-proficiency multiplier stored alongside each skill. */
export const skillMultiplier = (data: SheetData, skill: string) => {
  const multiplier = Number(data[`${skill}_particularite`]);
  return Number.isFinite(multiplier) && multiplier >= 1 ? Math.floor(multiplier) : 1;
};

export const skillBonus = (data: SheetData, { key, ability }: { key: string; ability: string }) => abilityModifier(data[ability])
  + (isFlagged(data, key) ? proficiencyBonus(data) * skillMultiplier(data, key) : 0);

export const derivedInitiative = (data: SheetData) => abilityModifier(data.dexterite);

export const initiativeBonus = (data: SheetData) => {
  const { initiative } = data;
  const value = typeof initiative === 'string' ? initiative.trim() : initiative;
  const manual = typeof value === 'string' || typeof value === 'number' ? override(value) : null;
  return manual ?? derivedInitiative(data);
};

export const derivedPassivePerception = (data: SheetData) => PASSIVE_SCORE_BASE + skillBonus(data, PERCEPTION_SKILL);

export const spellcastingAbility = (data: SheetData) => fieldText(data.caracteristique_incantation) || DEFAULT_SPELLCASTING_ABILITY;

export const derivedSpellcastingModifier = (data: SheetData) => abilityModifier(data[spellcastingAbility(data)]);

/** A typed modifier flows on into the save DC and the attack bonus. */
export const spellcastingModifier = (data: SheetData) => override(data.modificateur_incantation) ?? derivedSpellcastingModifier(data);

export const derivedSpellSaveDC = (data: SheetData) => SPELL_SAVE_DC_BASE + proficiencyBonus(data) + spellcastingModifier(data);

export const derivedSpellAttackBonus = (data: SheetData) => proficiencyBonus(data) + spellcastingModifier(data);

export const spellAttackBonus = (data: SheetData) => override(data.bonus_attaque_sort) ?? derivedSpellAttackBonus(data);
