import type { DiceSetId } from './diceSets';

/** More of them would be too small to be read on a phone. */
const MOST = 24;
/** What each set brings, from the first die to the last. */
const ROUNDS = [20, 12, 8, 6, 10, 4];

/** Dice of all of these sets at once: the d20 of each, then as many others as the table can hold, the same ones for everybody. */
export const everyDieOf = (sets: readonly DiceSetId[]) => ROUNDS
  .filter((_, round) => round === 0 || sets.length * (round + 1) <= MOST)
  .flatMap((sides) => sets.map((from) => ({ sides, from })));
