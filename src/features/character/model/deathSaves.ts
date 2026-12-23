import type { SheetData } from '../../../shared/sheet/types';
import { fieldInteger, fieldText } from '../../../shared/sheet/fieldText';
import {
  DEATH_SAVE_FAILURE, DEATH_SAVE_FIELDS, DEATH_SAVE_SUCCESS, deathSaveBoxes,
} from '../../../shared/sheet/deathSaves';

export * from '../../../shared/sheet/deathSaves';

const DIFFICULTY = 10;

/** Tells a natural 20 from a companion who spares a single hit point: both bring the character back with 1 HP. */
export const DEATH_SAVE_ACTION = 'death-save';

export const deathSaveMarks = (data: SheetData, group: string) => deathSaveBoxes(group).filter((field) => data[field] === 'true').length;

export const withDeathSaveMarks = (data: SheetData, group: string, count: number): SheetData => ({
  ...data, ...Object.fromEntries(deathSaveBoxes(group).map((field, index) => [field, String(index < count)])),
});

const isComplete = (data: SheetData, group: string) => deathSaveBoxes(group).every((field) => data[field] === 'true');

/** Three failures, and no hit point to say otherwise. */
export const isDead = (data: SheetData) => isComplete(data, DEATH_SAVE_FAILURE) && !(fieldInteger(data.points_vie_actuel) > 0);

/** Three successes or three failures: there is nothing left to roll. */
export const areDeathSavesOver = (data: SheetData) => isComplete(data, DEATH_SAVE_SUCCESS) || isComplete(data, DEATH_SAVE_FAILURE);

const isMarked = (data: SheetData) => DEATH_SAVE_FIELDS.some((field) => data[field] === 'true');

/** Down, already rolling, or with no hit points recorded to tell. */
export const needsDeathSaves = (data: SheetData) => !(fieldInteger(data.points_vie_actuel) > 0) || isMarked(data);

/** The same for the page, where a sheet still to be filled has no reason to be dying. */
export const isDying = (data: SheetData) => (fieldText(data.points_vie_actuel).trim() !== '' && !(fieldInteger(data.points_vie_actuel) > 0)) || isMarked(data);

const mark = (data: SheetData, group: string, count: number): SheetData => ({
  ...data,
  ...Object.fromEntries(deathSaveBoxes(group).filter((field) => data[field] !== 'true').slice(0, count).map((field) => [field, 'true'])),
});

/** Back on their feet with 1 HP, and nothing left of the saves. */
export function revived(data: SheetData): SheetData {
  const next: SheetData = { ...data, points_vie_actuel: '1' };
  DEATH_SAVE_FIELDS.forEach((field) => delete next[field]);
  return next;
}

/** 10 or more is a success. A natural 1 counts as two failures, a natural 20 brings the character back with 1 HP. */
export function afterDeathSave(data: SheetData, natural: number): SheetData {
  if (natural === 20) return revived(data);
  if (natural >= DIFFICULTY) return mark(data, DEATH_SAVE_SUCCESS, 1);
  return mark(data, DEATH_SAVE_FAILURE, natural === 1 ? 2 : 1);
}
