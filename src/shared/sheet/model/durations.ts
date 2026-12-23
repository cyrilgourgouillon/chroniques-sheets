import { fieldInteger } from '../fieldText';
import type { SheetData } from '../types';

const DURATIONS = 'durees';
export const CONCENTRATION_STATE = 'concentration';
/** An hour and a half: beyond, nobody counts in rounds. */
export const MAX_ROUNDS = 999;

const readDurations = (data: SheetData): Record<string, unknown> => {
  const durations: unknown = data[DURATIONS];
  return durations && typeof durations === 'object' && !Array.isArray(durations) ? { ...durations } : {};
};

/** How many rounds a state still lasts. Null when nobody counts them. */
export function roundsLeft(data: SheetData, state: string): number | null {
  const durations = readDurations(data);
  const rounds = Object.hasOwn(durations, state) ? fieldInteger(durations[state]) : NaN;
  return rounds > 0 ? Math.min(MAX_ROUNDS, rounds) : null;
}

export function withRounds(data: SheetData, state: string, rounds: number | null): SheetData {
  const wanted = rounds && rounds > 0 ? Math.min(MAX_ROUNDS, rounds) : null;
  const { [state]: old, ...others } = readDurations(data);
  if (wanted === null ? old === undefined : roundsLeft(data, state) === wanted) return data;
  const durations = wanted === null ? others : { ...others, [state]: wanted };
  const { [DURATIONS]: replaced, ...rest } = data;
  return Object.keys(durations).length ? { ...data, [DURATIONS]: durations } : rest;
}
