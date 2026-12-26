import { thrownDice, type Roll } from '@/features/dice/model';
import {
  emptyCounters, rollContribution, withContribution, type BestHit, type Counter,
} from './sessionStats';

const D20 = 20;
/** The dice that everybody has. The others are only counted with the rest. */
export const KNOWN_DICE = [4, 6, 8, 10, 12, D20, 100] as const;
export type KnownDie = (typeof KNOWN_DICE)[number];

/** What only happens to a pair of d20, and what a day of play is made of. */
const MARKS = [
  'advantages', 'disadvantages', 'pointsGained', 'pointsLost', 'onesErased', 'twentiesLost', 'rescues', 'tragedies', 'twins', 'doubleOnes', 'doubleTwenties',
  'diceCount', 'dicePoints', 'mostDice', 'highest', 'drought', 'longestDrought', 'streak', 'longestStreak', 'sessions', 'days', 'afterMidnight',
] as const;
export type Mark = (typeof MARKS)[number];

/** Everything that was rolled in this browser since it is counted, all characters together. It never starts over by itself. */
export interface Tally extends Record<Counter | Mark, number> {
  since: number;
  /** The last day that dice were rolled, as this device names it. */
  lastDay: string;
  bestHit: BestHit | null;
  /** How many times each face of the d20 came up, the discarded dice included: a die is not less fair for not being kept. */
  faces: readonly number[];
  /** How many of each die, and what they add up to. */
  dice: Readonly<Record<KnownDie, readonly [count: number, total: number]>>;
  /** The rolls of each day of the week, from Sunday. */
  week: readonly number[];
}

export const emptyTally = (now: number): Tally => ({
  ...emptyCounters(),
  ...Object.fromEntries(MARKS.map((mark) => [mark, 0])) as Record<Mark, number>,
  since: now,
  lastDay: '',
  bestHit: null,
  faces: Array.from({ length: D20 }, () => 0),
  dice: Object.fromEntries(KNOWN_DICE.map((sides) => [sides, [0, 0]])) as unknown as Tally['dice'],
  week: Array.from({ length: 7 }, () => 0),
});

interface Pair {
  kept: number;
  lost: number;
  isAdvantage: boolean;
}

/** The pairs of d20 of which only one counts. Two d20 that add up have nothing to do with each other. */
export function pairsOf({ request, dice, strikes }: Roll): Pair[] {
  const rank = request.expression.groups.find(({ sides, keep }) => sides === D20 && keep)?.keep?.rank;
  const isAdvantage = request.mode === 'avantage' || (request.mode !== 'desavantage' && rank === 'highest');
  return (strikes?.map(({ result }) => result.dice) ?? [dice]).flatMap((thrown) => {
    const [one, other, ...more] = thrown.filter(({ sides }) => sides === D20);
    if (!other || more.length || one.dropped === other.dropped) return [];
    const [kept, lost] = one.dropped ? [other, one] : [one, other];
    return [{ kept: kept.value, lost: lost.value, isAdvantage }];
  });
}

/** What a pair of d20 changes, or takes back with a `sign` of −1. One more point here is one that a single die would have missed, on average. */
function withPair(tally: Tally, { kept, lost, isAdvantage }: Pair, sign: 1 | -1 = 1): Tally {
  const add = (mark: Mark, condition: boolean, amount = 1) => ({ [mark]: Math.max(0, tally[mark] + (condition ? sign * amount : 0)) });
  const apart = Math.abs(kept - lost) / 2;
  return {
    ...tally,
    ...add(isAdvantage ? 'advantages' : 'disadvantages', true),
    ...add(isAdvantage ? 'pointsGained' : 'pointsLost', true, apart),
    ...add('onesErased', isAdvantage && lost === 1 && kept > 1),
    ...add('twentiesLost', !isAdvantage && lost === D20 && kept < D20),
    ...add('rescues', isAdvantage && lost === 1 && kept === D20),
    ...add('tragedies', !isAdvantage && lost === D20 && kept === 1),
    ...add('twins', kept === lost),
    ...add('doubleOnes', isAdvantage && kept === 1),
    ...add('doubleTwenties', !isAdvantage && kept === D20),
  };
}

/** How long since the last 20, and how many in a row. Only the d20 that count do. */
function withRun(tally: Tally, value: number): Tally {
  const drought = value === D20 ? 0 : tally.drought + 1;
  const streak = value === D20 ? tally.streak + 1 : 0;
  return {
    ...tally, drought, streak, longestDrought: Math.max(tally.longestDrought, drought), longestStreak: Math.max(tally.longestStreak, streak),
  };
}

const dayOf = (when: Date) => `${when.getFullYear()}-${when.getMonth() + 1}-${when.getDate()}`;
/** The game that goes on past midnight still belongs to the night. */
const SUNRISE = 6;

/** The d20 of a roll that count. */
const keptD20 = ({ dice }: Roll) => dice.filter(({ sides, dropped }) => sides === D20 && !dropped).map(({ value }) => value);

/** Adds a roll and everything that fell with it. When it completes another one, only the dice thrown since are new. */
export function withRoll(tally: Tally, roll: Roll, now: number): Tally {
  const when = new Date(now);
  const isNew = Number(!roll.completes);
  const thrown = thrownDice(roll);
  const { bestHit, ...contribution } = rollContribution(roll);
  const faces = [...tally.faces];
  const dice = { ...tally.dice };
  thrown.forEach(({ sides, value }) => {
    if (sides === D20) faces[value - 1] += 1;
    const known = KNOWN_DICE.find((die) => die === sides);
    if (known) dice[known] = [dice[known][0] + 1, dice[known][1] + value];
  });
  const counted: Tally = {
    ...withContribution(tally, contribution),
    bestHit: bestHit && bestHit.total > (tally.bestHit?.total ?? 0) ? bestHit : tally.bestHit,
    faces,
    dice,
    diceCount: tally.diceCount + thrown.length,
    dicePoints: tally.dicePoints + thrown.reduce((sum, { value }) => sum + value, 0),
    mostDice: Math.max(tally.mostDice, thrown.length),
    highest: Math.max(tally.highest, ...(roll.strikes?.map(({ result }) => result.total) ?? [roll.total])),
    week: tally.week.map((rolls, day) => rolls + (day === when.getDay() ? isNew : 0)),
    afterMidnight: tally.afterMidnight + (when.getHours() < SUNRISE ? isNew : 0),
    days: tally.days + Number(tally.lastDay !== dayOf(when)),
    lastDay: dayOf(when),
  };
  // One of the two may have been thrown again: the pair is the same, and counts once.
  const unpaired = roll.completes ? pairsOf(roll.completes.roll).reduce((sum, pair) => withPair(sum, pair, -1), counted) : counted;
  const paired = pairsOf(roll).reduce((sum, pair) => withPair(sum, pair), unpaired);
  if (!roll.completes) return keptD20(roll).reduce(withRun, paired);
  // The first d20 has already had its say: the run only changes if a 20 has come, or gone.
  const [had, has] = [roll.completes.roll, roll].map((one) => keptD20(one).includes(D20));
  return had === has ? paired : withRun(paired, has ? D20 : 0);
}

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** Whatever is stored, every count is a number and nothing is missing. */
export function normalizeTally(stored: unknown): Tally | null {
  if (!stored || typeof stored !== 'object') return null;
  const source = stored as Record<string, unknown>;
  if (!isCount(source.since)) return null;
  const blank = emptyTally(source.since);
  const counts = Object.fromEntries(Object.entries(blank).filter(([key, value]) => typeof value === 'number' && isCount(source[key])).map(([key]) => [key, source[key]]));
  const row = (list: unknown, length: number) => Array.from({ length }, (_, index) => {
    const value: unknown = Array.isArray(list) ? list[index] : 0;
    return isCount(value) ? Math.max(0, value) : 0;
  });
  const dice = (source.dice && typeof source.dice === 'object' ? source.dice : {}) as Record<string, unknown>;
  const hit = source.bestHit as Partial<Record<'total' | 'source', unknown>> | null | undefined;
  return {
    ...blank,
    ...counts,
    lastDay: typeof source.lastDay === 'string' ? source.lastDay : '',
    bestHit: hit && isCount(hit.total) && typeof hit.source === 'string' ? { total: hit.total, source: hit.source } : null,
    faces: row(source.faces, D20),
    week: row(source.week, 7),
    dice: Object.fromEntries(KNOWN_DICE.map((sides) => [sides, row(dice[sides], 2)])) as unknown as Tally['dice'],
  };
}
