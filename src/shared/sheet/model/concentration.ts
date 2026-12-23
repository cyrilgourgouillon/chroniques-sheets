import { fieldInteger, fieldText } from '../fieldText';
import type { SheetData } from '../types';
import { CONCENTRATION_STATE, withRounds } from './durations';

const SPELL = 'concentration';
/** The difficulty of a saving throw still to be rolled. */
const PENDING_SAVE = 'concentration_dd';

const EASIEST_SAVE = 10;
const HARDEST_SAVE = 30;

/** The spell the character concentrates on, or nothing. */
export const concentrationSpell = (data: SheetData) => fieldText(data[SPELL]).trim();

/** The difficulty of the saving throw that damage has just called for. */
export function pendingConcentrationSave(data: SheetData): number | null {
  const difficulty = fieldInteger(data[PENDING_SAVE]);
  return concentrationSpell(data) && difficulty > 0 ? difficulty : null;
}

const withoutSave = (data: SheetData): SheetData => {
  const { [PENDING_SAVE]: save, ...others } = data;
  return save === undefined ? data : others;
};

export function endConcentration(data: SheetData): SheetData {
  const { [SPELL]: spell, ...others } = withoutSave(data);
  return spell === undefined ? withoutSave(data) : withRounds(others, CONCENTRATION_STATE, null);
}

/** One spell at a time: a new one takes the place of the last. */
export const concentrateOn = (data: SheetData, spell: string): SheetData => (spell.trim()
  ? { ...endConcentration(data), [SPELL]: spell.trim() } : endConcentration(data));

/** Half the damage taken, and never less than 10. */
export const concentrationDifficulty = (damage: number) => Math.min(HARDEST_SAVE, Math.max(EASIEST_SAVE, Math.floor(damage / 2)));

/** Damage puts the spell at risk, and falling ends it. The hardest of the saves still to be rolled is kept. */
export function threatenConcentration(data: SheetData, damage: number, isDown: boolean): SheetData {
  if (!concentrationSpell(data)) return data;
  if (isDown) return endConcentration(data);
  return { ...data, [PENDING_SAVE]: String(Math.max(pendingConcentrationSave(data) ?? 0, concentrationDifficulty(damage))) };
}

/** Held or lost, once the saving throw is known. Without a total, the player settles it without rolling. */
export function afterConcentrationSave(data: SheetData, total?: number): SheetData {
  const difficulty = pendingConcentrationSave(data);
  if (difficulty === null) return data;
  return total === undefined || total >= difficulty ? withoutSave(data) : endConcentration(data);
}
