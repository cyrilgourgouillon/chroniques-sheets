import { levelOfExperience } from '@/features/character/model';
import type { TranslationKey } from '@/shared/i18n';
import type { Tally } from './tally';

const FACES = 20;
export const EXPECTED_D20 = 10.5;
/** How far a d20 usually falls from its average. */
const SPREAD = Math.sqrt((FACES * FACES - 1) / 12);
/** Below this, luck is only noise. */
export const ENOUGH_D20 = 20;
/** Each face has to be expected five times for the test to mean something. */
export const ENOUGH_FOR_FAIRNESS = 100;
const EXPERIENCE_PER_DIE = 10;
const DIE_HEIGHT = 0.02;

/** The share of a normal law under a value, close enough for a joke (Abramowitz and Stegun, 7.1.26). */
export function shareUnder(score: number) {
  const x = Math.abs(score) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const tail = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x);
  return score < 0 ? tail / 2 : 1 - tail / 2;
}

/** The average of all the d20, and how many players with fair dice would have done worse. Null until there are enough of them. */
export function luckOf({ faces }: Pick<Tally, 'faces'>) {
  const count = faces.reduce((sum, times) => sum + times, 0);
  const average = count ? faces.reduce((sum, times, face) => sum + times * (face + 1), 0) / count : null;
  if (average === null || count < ENOUGH_D20) return { count, average, share: null };
  return { count, average, share: shareUnder(((average - EXPECTED_D20) * Math.sqrt(count)) / SPREAD) };
}

/** Whether the dice are loaded: the khi-two of the twenty faces, and the chance that fair dice fall that unevenly (Wilson and Hilferty). */
export function fairnessOf({ faces }: Pick<Tally, 'faces'>) {
  const count = faces.reduce((sum, times) => sum + times, 0);
  if (count < ENOUGH_FOR_FAIRNESS) return null;
  const wanted = count / FACES;
  const distance = faces.reduce((sum, times) => sum + (times - wanted) ** 2 / wanted, 0);
  const free = FACES - 1;
  const score = (Math.cbrt(distance / free) - (1 - 2 / (9 * free))) / Math.sqrt(2 / (9 * free));
  const chance = 1 - shareUnder(score);
  return { distance, chance, isSuspect: chance < 0.01 };
}

/** One die, ten experience points: the player goes up as a character does. */
export function playerLevel({ diceCount }: Pick<Tally, 'diceCount'>) {
  const experience = diceCount * EXPERIENCE_PER_DIE;
  return { experience, ...levelOfExperience(experience) };
}

/** What a pile of dice is as high as, from the smallest. */
const LANDMARKS: readonly (readonly [height: number, key: TranslationKey])[] = [
  [0, 'pileThumb'], [0.08, 'pilePotion'], [0.12, 'pileMug'], [0.24, 'pileCat'], [0.45, 'pileStool'], [0.9, 'pileGoblin'], [1.7, 'pileHuman'], [2.8, 'pileOgre'], [4.8, 'pileHillGiant'], [7.8, 'pileStormGiant'], [12, 'pileOak'], [25, 'pileWatchtower'], [50, 'pileBelfry'], [100, 'pileCathedral'], [300, 'pileMage'],
];

export function pileOf({ diceCount }: Pick<Tally, 'diceCount'>) {
  const height = diceCount * DIE_HEIGHT;
  return { height, key: LANDMARKS.filter(([least]) => height >= least).at(-1)![1] };
}

type Order = 'lawful' | 'neutral' | 'chaotic';
type Fortune = 'lucky' | 'neutral' | 'unlucky';
const ALIGNMENTS: Record<Order, Record<Fortune, TranslationKey>> = {
  lawful: { lucky: 'lawfulLucky', neutral: 'lawfulNeutral', unlucky: 'lawfulUnlucky' },
  neutral: { lucky: 'neutralLucky', neutral: 'trueNeutral', unlucky: 'neutralUnlucky' },
  chaotic: { lucky: 'chaoticLucky', neutral: 'chaoticNeutral', unlucky: 'chaoticUnlucky' },
};

/** Who plays at any hour is chaotic, who never plays late is lawful. The other half is up to the dice. */
export function alignmentOf(tally: Pick<Tally, 'faces' | 'rolls' | 'afterMidnight'>): TranslationKey {
  const { share } = luckOf(tally);
  const late = tally.rolls ? tally.afterMidnight / tally.rolls : 0;
  let order: Order = 'neutral';
  if (tally.rolls >= ENOUGH_D20 && late === 0) order = 'lawful';
  if (late >= 0.15) order = 'chaotic';
  let fortune: Fortune = 'neutral';
  if (share !== null && share >= 0.7) fortune = 'lucky';
  if (share !== null && share <= 0.3) fortune = 'unlucky';
  return ALIGNMENTS[order][fortune];
}

const [LEAST, MOST] = [8, 20];
/** As points are bought: from 8 for who has done nothing, and always slower. */
const grown = (amount: number, first: number, pace: number) => Math.min(MOST, Math.max(LEAST, Math.round(LEAST + pace * Math.log2(1 + amount / first))));

/** What the notebook has counted besides the dice. */
export interface Habits {
  handThrows: number;
  commands: number;
  nights: number;
}

/** The six abilities of who plays, each earned by something they do. */
export function abilitiesOf(tally: Tally, { handThrows, commands, nights }: Habits) {
  const { share } = luckOf(tally);
  return [
    {
      shortKey: 'strengthShort', labelKey: 'strengthLabel', score: grown(tally.bestHit?.total ?? 0, 8, 3), reasonKey: 'strengthReason', amount: tally.bestHit?.total ?? 0,
    },
    {
      shortKey: 'dexterityShort', labelKey: 'dexterity', score: grown(handThrows, 3, 2), reasonKey: 'dexterityReason', amount: handThrows,
    },
    {
      shortKey: 'constitutionShort', labelKey: 'constitution', score: grown(tally.damageTaken, 15, 1.7), reasonKey: 'constitutionReason', amount: tally.damageTaken,
    },
    {
      shortKey: 'intelligenceShort', labelKey: 'intelligence', score: grown(commands, 4, 2), reasonKey: 'intelligenceReason', amount: commands,
    },
    {
      shortKey: 'wisdomShort', labelKey: 'wisdom', score: grown(nights, 1, 2.2), reasonKey: 'wisdomReason', amount: nights,
    },
    {
      shortKey: 'charismaShort', labelKey: 'charisma', score: share === null ? 10 : Math.round(3 + 17 * share), reasonKey: 'charismaReason', amount: share === null ? null : Math.round(share * 100),
    },
  ] as const;
}

/** How likely this many d20 are to go without a 20. */
export const droughtChance = (count: number) => (1 - 1 / FACES) ** count;
/** One chance in this many to roll that many 20s in a row. */
export const streakOdds = (count: number) => FACES ** count;

/** The day of the week with the most rolls, from Sunday. Null when there is none. */
export const favouriteDay = ({ week }: Pick<Tally, 'week'>) => (Math.max(...week) > 0 ? week.indexOf(Math.max(...week)) : null);
