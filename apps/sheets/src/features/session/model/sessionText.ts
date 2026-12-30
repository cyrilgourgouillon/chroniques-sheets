import { characterLevel } from '@/features/character/model';
import { coinAmount } from '@/features/inventory/model';
import { getLanguage, t, type TranslationKey } from '@/shared/i18n';
import { COIN_VALUES } from '@/shared/sheet/currency';
import { readHitPoints } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import type { SessionStats } from './sessionStats';
import { averageCheck, sessionTitle } from './sessionTitle';

const MOST_LINES = 6;
const HOUR = 60;

export interface CountedLine {
  value: string;
  label: string;
}

const signedAmount = (amount: number) => `${amount < 0 ? '−' : '+'}${coinAmount(Math.abs(amount))}`;
const goldAmount = ({ copper }: SessionStats) => Math.round((copper / COIN_VALUES.po) * 10) / 10;
const gold = (stats: SessionStats) => `${signedAmount(goldAmount(stats))} ${t('po')}`;
const average = (stats: SessionStats) => (averageCheck(stats) ?? 0).toLocaleString(getLanguage(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** What stood out, then what fills the rest: never more than the card can hold. */
export function countedLines(stats: SessionStats): CountedLine[] {
  const count = (value: number, labelKey: TranslationKey, text = String(value)) => (value ? [{ value: text, label: t(labelKey) }] : []);
  return [
    ...count(stats.damageDealt, 'damageDealtCount'),
    ...count(stats.damageTaken, 'damageTakenCount'),
    ...count(stats.falls, 'fallsCount'),
    ...count(stats.healed, 'healedCount'),
    ...count(stats.slots, 'slotsCount'),
    ...count(stats.rounds, 'roundsCount'),
    ...count(Math.abs(stats.copper) >= COIN_VALUES.po ? stats.copper : 0, stats.copper > 0 ? 'goldGained' : 'goldSpent', `${coinAmount(Math.abs(goldAmount(stats)))} ${t('po')}`),
    ...count(stats.experience, 'experienceCount', signedAmount(stats.experience)),
    ...count(stats.d20Count, 'averageD20', average(stats)),
    ...count(stats.rolls, 'rollsCount'),
  ].slice(0, MOST_LINES);
}

export function sessionLength({ startedAt, updatedAt }: SessionStats) {
  const minutes = Math.round((updatedAt - startedAt) / 60_000);
  if (minutes < 1) return '';
  return minutes < HOUR ? t('sessionMinutes', { minutes }) : t('sessionHours', { hours: Math.floor(minutes / HOUR), minutes: String(minutes % HOUR).padStart(2, '0') });
}

export const sessionDay = ({ startedAt }: SessionStats) => new Date(startedAt).toLocaleDateString(getLanguage() === 'fr' ? 'fr' : 'en', { day: 'numeric', month: 'long', year: 'numeric' });
export const sessionDate = (stats: SessionStats) => t('sessionOf', { date: sessionDay(stats) });

/** The title and what earned it, in words. */
export function sessionHonor(stats: SessionStats, data: SheetData) {
  const { titleKey, reasonKey } = sessionTitle(stats, { level: characterLevel(data), maximum: readHitPoints(data).maximum ?? 0 });
  const {
    triumphs, failures, falls, damageTaken, damageDealt, healed, slots, rounds,
  } = stats;
  return {
    title: t(titleKey),
    reason: t(reasonKey, {
      triumphs, failures, falls, damageTaken, damageDealt, healed, slots, rounds, average: average(stats), gold: gold(stats),
    }),
  };
}

/** The three figures that everyone asks for. */
export function headlines({ triumphs, failures, bestHit }: SessionStats): (CountedLine & { detail?: string; kind: 'triumph' | 'failure' | 'hit' })[] {
  return [
    { kind: 'triumph', value: String(triumphs), label: t(triumphs > 1 ? 'naturalTwenties' : 'naturalTwenty') },
    { kind: 'failure', value: String(failures), label: t(failures > 1 ? 'naturalOnes' : 'naturalOne') },
    {
      kind: 'hit', value: bestHit ? String(bestHit.total) : '–', label: t('bestHit'), detail: bestHit?.source,
    },
  ];
}
