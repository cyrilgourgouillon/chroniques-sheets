import { t } from '@/shared/i18n';
import { fieldInteger } from '@/shared/sheet/fieldText';
import { withRounds } from '@/shared/sheet/model/durations';
import type { SheetData } from '@/shared/sheet/types';
import { characterStates } from './states';

const ROUND = 'tour';
/** What a turn is made of. */
export const TURN_PARTS = ['action', 'bonus', 'reaction'] as const;
export type TurnPart = (typeof TURN_PARTS)[number];
const partField = (part: TurnPart) => `${ROUND}_${part}`;

/** The round of the fight, or null outside of one: most of the time, nobody counts. */
export function currentRound(data: SheetData): number | null {
  const round = fieldInteger(data[ROUND]);
  return round > 0 ? round : null;
}

export const isPartSpent = (data: SheetData, part: TurnPart) => data[partField(part)] === 'true';

export function withPart(data: SheetData, part: TurnPart, isSpent: boolean): SheetData {
  if (isPartSpent(data, part) === isSpent) return data;
  const { [partField(part)]: old, ...others } = data;
  return isSpent ? { ...data, [partField(part)]: 'true' } : others;
}

/** An attack or a spell takes its part of the turn. Outside a fight it takes nothing. */
export const spendPart = (data: SheetData, part: TurnPart | null) => (part && currentRound(data) !== null ? withPart(data, part, true) : data);

const freshTurn = (data: SheetData) => TURN_PARTS.reduce((sheet, part) => withPart(sheet, part, false), data);

export const startFight = (data: SheetData): SheetData => ({ ...freshTurn(data), [ROUND]: '1' });

export function endFight(data: SheetData): SheetData {
  const { [ROUND]: round, ...others } = freshTurn(data);
  return round === undefined ? data : others;
}

const countedStates = (data: SheetData) => characterStates(data).filter(({ rounds }) => rounds !== null);

/** What the next turn puts an end to, in words. */
export function endingText(data: SheetData) {
  const names = countedStates(data).filter(({ rounds }) => rounds === 1).map(({ label }) => label).join(', ');
  return names && t('statesEnded', { names });
}

/** The turn of the character comes back: everything is available again, and what lasts has one round less. */
export function nextTurn(data: SheetData): SheetData {
  const round = currentRound(data);
  if (round === null) return data;
  const aged = countedStates(data).reduce((sheet, { id, rounds, remove }) => (rounds === 1 ? remove(sheet) : withRounds(sheet, id, (rounds ?? 0) - 1)), data);
  return { ...freshTurn(aged), [ROUND]: String(round + 1) };
}

/** A rest outlasts anything counted in rounds, and the fight. */
export const afterTheFight = (data: SheetData): SheetData => countedStates(data).reduce((sheet, { remove }) => remove(sheet), endFight(data));
