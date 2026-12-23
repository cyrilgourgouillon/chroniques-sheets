import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';
import {
  DEFAULT_DICE_SET, DICE_SET_FIELD, diceSetNamed, type DiceSetId,
} from './diceSets';

/** What the sheet holds for a character who takes whatever dice come to hand. */
export const RANDOM_DICE = 'random';
export const hasRandomDice = (data: SheetData) => fieldText(data[DICE_SET_FIELD]) === RANDOM_DICE;

/** The sets to choose from: those of the player, which the collection makes known. */
let pool: readonly DiceSetId[] = [DEFAULT_DICE_SET];
/** Those of the next throw. They are known ahead of time, to be ready when it comes. */
let upcoming: DiceSetId = DEFAULT_DICE_SET;
let thrown: { roll: number; set: DiceSetId } | undefined;

/** Never the same twice in a row, unless there are only two: they would take turns, and that is no longer chance. */
function draw(last: DiceSetId) {
  const others = pool.length > 2 ? pool.filter((set) => set !== last) : pool;
  return others[Math.floor(Math.random() * others.length)] ?? DEFAULT_DICE_SET;
}

/** The sets that chance may give. */
export function setRandomPool(found: readonly DiceSetId[]) {
  pool = [DEFAULT_DICE_SET, ...found.filter((set) => set !== DEFAULT_DICE_SET)];
  if (!pool.includes(upcoming)) upcoming = draw(upcoming);
}

/** The dice of a roll, however often it is asked: chance only speaks once for each. */
export function randomDiceFor(roll: number) {
  if (thrown?.roll !== roll) {
    thrown = { roll, set: upcoming };
    upcoming = draw(upcoming);
  }
  return thrown.set;
}

/** Others, for who only wants to look at them. */
export function drawOtherDice() {
  upcoming = draw(upcoming);
  return upcoming;
}

/** The set of the character. A sheet that comes from elsewhere brings its own, found here or not. */
export const diceSetOf = (data: SheetData): DiceSetId => (hasRandomDice(data) ? upcoming : diceSetNamed(fieldText(data[DICE_SET_FIELD])).id as DiceSetId);
