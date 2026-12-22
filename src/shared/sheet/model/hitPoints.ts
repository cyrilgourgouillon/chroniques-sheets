import { DEATH_SAVE_FIELDS } from '../deathSaves';
import { fieldInteger } from '../fieldText';
import type { SheetData } from '../types';
import { endConcentration, threatenConcentration } from './concentration';

export type HitPointChange = 'damage' | 'heal' | 'temp';

const positive = (value: unknown) => Math.max(0, fieldInteger(value) || 0);

export function readHitPoints(data: SheetData) {
  const maximum = fieldInteger(data.points_vie_max);
  return {
    current: positive(data.points_vie_actuel),
    temporary: positive(data.points_vie_temp),
    maximum: maximum >= 0 ? maximum : null,
  };
}

const withoutDeathSaves = (data: SheetData) => Object.fromEntries(Object.entries(data).filter(([field]) => !DEATH_SAVE_FIELDS.includes(field)));

/** Puts the hit points right, without it being damage or healing: nothing is absorbed, and no spell is at risk. */
export function setHitPoints(data: SheetData, points: number): SheetData {
  const left = Math.max(0, points);
  const next = { ...(left > 0 && readHitPoints(data).current === 0 ? withoutDeathSaves(data) : data), points_vie_actuel: String(left) };
  return left === 0 ? endConcentration(next) : next;
}

/**
 * Damage eats the temporary hit points first. Healing stops at the maximum. Temporary points never add up.
 * A character brought back from 0 has no death save left to make.
 */
export function changeHitPoints(data: SheetData, change: HitPointChange, points: number): SheetData {
  if (points <= 0) return data;
  const { current, temporary, maximum } = readHitPoints(data);
  if (change === 'temp') return { ...data, points_vie_temp: String(Math.max(temporary, points)) };
  if (change === 'heal') {
    const healed = Math.min(maximum ?? Infinity, current + points);
    return { ...(current === 0 && healed > 0 ? withoutDeathSaves(data) : data), points_vie_actuel: String(healed) };
  }
  const absorbed = Math.min(temporary, points);
  const left = Math.max(0, current - points + absorbed);
  // What the temporary points absorb still shakes the character.
  return threatenConcentration({
    ...data,
    points_vie_temp: String(temporary - absorbed),
    points_vie_actuel: String(left),
  }, points, left === 0);
}
