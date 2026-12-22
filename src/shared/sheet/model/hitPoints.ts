import { fieldInteger } from '../fieldText';
import type { SheetData } from '../types';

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

/** Damage eats the temporary hit points first. Healing stops at the maximum. Temporary points never add up. */
export function changeHitPoints(data: SheetData, change: HitPointChange, points: number): SheetData {
  if (points <= 0) return data;
  const { current, temporary, maximum } = readHitPoints(data);
  if (change === 'temp') return { ...data, points_vie_temp: String(Math.max(temporary, points)) };
  if (change === 'heal') return { ...data, points_vie_actuel: String(Math.min(maximum ?? Infinity, current + points)) };
  const absorbed = Math.min(temporary, points);
  return {
    ...data,
    points_vie_temp: String(temporary - absorbed),
    points_vie_actuel: String(Math.max(0, current - points + absorbed)),
  };
}
