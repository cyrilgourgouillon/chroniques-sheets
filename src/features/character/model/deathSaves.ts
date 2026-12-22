import type { SheetData } from '../../../shared/sheet/types';
import { fieldInteger } from '../../../shared/sheet/fieldText';
import { range } from '../../../shared/utils/range';

export const DEATH_SAVE_BOXES = 3;
export const DEATH_SAVE_SUCCESS = 'mort_succes';
export const DEATH_SAVE_FAILURE = 'mort_echecs';
const DIFFICULTY = 10;

const boxes = (group: string) => range(DEATH_SAVE_BOXES).map((index) => `${group}_${index + 1}`);

export const DEATH_SAVE_FIELDS = [...boxes(DEATH_SAVE_SUCCESS), ...boxes(DEATH_SAVE_FAILURE)];

const isComplete = (data: SheetData, group: string) => boxes(group).every((field) => data[field] === 'true');

/** Three successes or three failures: there is nothing left to roll. */
export const areDeathSavesOver = (data: SheetData) => isComplete(data, DEATH_SAVE_SUCCESS) || isComplete(data, DEATH_SAVE_FAILURE);

/** Down, already rolling, or with no hit points recorded to tell. */
export const needsDeathSaves = (data: SheetData) => !(fieldInteger(data.points_vie_actuel) > 0)
  || DEATH_SAVE_FIELDS.some((field) => data[field] === 'true');

const mark = (data: SheetData, group: string, count: number): SheetData => ({
  ...data,
  ...Object.fromEntries(boxes(group).filter((field) => data[field] !== 'true').slice(0, count).map((field) => [field, 'true'])),
});

/** 10 or more is a success. A natural 1 counts as two failures, a natural 20 brings the character back with 1 HP. */
export function afterDeathSave(data: SheetData, natural: number): SheetData {
  if (natural === 20) {
    const next: SheetData = { ...data, points_vie_actuel: '1' };
    DEATH_SAVE_FIELDS.forEach((field) => delete next[field]);
    return next;
  }
  if (natural >= DIFFICULTY) return mark(data, DEATH_SAVE_SUCCESS, 1);
  return mark(data, DEATH_SAVE_FAILURE, natural === 1 ? 2 : 1);
}
