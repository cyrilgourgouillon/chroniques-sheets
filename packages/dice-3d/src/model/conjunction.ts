import type { RolledDie } from '@chroniques/dice-core';
import type { DiceSetId } from './diceSets';

const D20 = 20;

/**
 * Where the two d20 of an advantage are when one fell on its 1 and the other on its 20, or null. Only one of the two
 * counts: two d20 that add up have nothing to do with each other. The one that does comes last: it will hide the other,
 * and its number is the one that is read.
 */
export function conjunctionOf(dice: readonly RolledDie[]): readonly [discarded: number, kept: number] | null {
  const places = dice.flatMap(({ sides }, index) => (sides === D20 ? [index] : []));
  for (let pair = 0; pair + 1 < places.length; pair += 2) {
    const [first, second] = [places[pair], places[pair + 1]];
    const [one, other] = [dice[first], dice[second]];
    if (one.dropped !== other.dropped && Math.min(one.value, other.value) === 1 && Math.max(one.value, other.value) === D20) return one.dropped ? [first, second] : [second, first];
  }
  return null;
}

/**
 * When only one of the two d20 of an advantage has something to say, the other has to be the moon: a 20 is the sun, and a 1
 * is a sun that goes out. When they meet, they fall as they come, and change parts in front of everybody if they have to.
 */
export function moonOf(dice: readonly RolledDie[]) {
  const other = dice.findIndex(({ sides, dropped }) => sides === D20 && dropped);
  return other < 0 ? undefined : other;
}

/** What two d20 held still, in the dark, may bring about. */
export interface Ritual {
  /** The dice only listen to a character who has inspiration. */
  isInspired: boolean;
  onAligned: () => void;
  onRefused: () => void;
  /** The light can come back. */
  onOver: () => void;
}

interface Omens {
  /** Nobody has seen an eclipse yet: the first conjunction shows one, whatever the dice. */
  isAwaited: boolean;
  /** Only by night. */
  ritual: Ritual | null;
}

let omens: Omens = { isAwaited: false, ritual: null };

/** Told by what keeps count of the finds, and by what makes the night fall. The dice themselves know neither. */
export const setOmens = (changes: Partial<Omens>) => { omens = { ...omens, ...changes }; };
export const readOmens = () => omens;

/** How long the result waits for the two dice to be done with the sky. */
export const CONJUNCTION_MS = 7050;

/** Whether this roll stops the sky: with the dice of an eclipse, each time. With any others, once, for whoever has never seen one. */
export const showsConjunction = ({ dice, request }: { dice: readonly RolledDie[]; request: { fromSheet?: boolean } }, set: DiceSetId) => (
  conjunctionOf(dice) !== null && (set === 'eclipse' || (omens.isAwaited && request.fromSheet === true))
);

/** How long the two dice have to be held still, in seconds. */
export const HOLD_SECONDS = 15;
/** Nothing shows at first: whoever only thinks before a throw is not to be disturbed. */
const UNNOTICED_SECONDS = 3;
/** From 0 to 1, how far they have gone towards each other. */
export const attractionAfter = (seconds: number) => Math.min(1, Math.max(0, (seconds - UNNOTICED_SECONDS) / (HOLD_SECONDS - UNNOTICED_SECONDS)));
