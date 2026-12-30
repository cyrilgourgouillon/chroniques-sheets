import { firstLanguage } from '@chroniques/common';
import { CLASSIC_THEMES, DEFAULT_THEME, type ClassicTheme } from '@chroniques/ui';
import { RACES, type Language } from '@chroniques/portrait';
import { tradeOf } from '@chroniques/portrait/crowd';
import { readPeople, type Somebody } from './people';

export interface Settings { theme: ClassicTheme; language: Language }

/** The groups that were drawn, the oldest first, and what was asked for. */
export interface Draws {
  groups: readonly (readonly Somebody[])[];
  /** The one on the wall. */
  at: number;
  trade: string | null;
  race: string | null;
}
/** Enough to find again somebody who went by too fast. */
export const LONGEST_MEMORY = 10;

export function load(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(`chroniques-portraits.${key}`) ?? 'null');
  } catch { return null; }
}
/** Whether it could be kept: a browser may refuse, or have no room left. */
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(`chroniques-portraits.${key}`, JSON.stringify(value));
    return true;
  } catch { return false; }
}

const fieldsOf = (stored: unknown) => (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>;

export function readSettings(stored: unknown): Settings {
  const { theme, language } = fieldsOf(stored);
  return { theme: CLASSIC_THEMES.find(({ value }) => value === theme)?.value ?? DEFAULT_THEME, language: language === 'en' || language === 'fr' ? language : firstLanguage() };
}

export function readDraws(stored: unknown): Draws {
  const {
    groups, at, trade, race,
  } = fieldsOf(stored);
  const known = (Array.isArray(groups) ? groups : []).map(readPeople).filter((group) => group.length > 0).slice(-LONGEST_MEMORY);
  return {
    groups: known,
    at: Number.isInteger(at) && known[at as number] ? at as number : Math.max(0, known.length - 1),
    trade: tradeOf(trade)?.value ?? null,
    race: RACES.find(({ value }) => value === race)?.value ?? null,
  };
}

/** A new group on the wall. What came after the one that was there is forgotten, as with any undo. */
export function hang(draws: Draws, group: readonly Somebody[]): Draws {
  const groups = [...draws.groups.slice(0, draws.at + 1), group].slice(-LONGEST_MEMORY);
  return { ...draws, groups, at: groups.length - 1 };
}
export const updateIn = (draws: Draws, next: Somebody): Draws => ({ ...draws, groups: draws.groups.map((group) => (group.some(({ id }) => id === next.id) ? group.map((one) => (one.id === next.id ? next : one)) : group)) });
