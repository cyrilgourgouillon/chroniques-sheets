import { firstLanguage, type Language } from '@chroniques/common';
import {
  criticalOf, type RolledDice, type RolledDie, type RollMode,
} from '@chroniques/dice-core';
import {
  DICE_SETS, GEM_NAMES, type DiceSetId, type GemName,
} from '@chroniques/dice-3d';
import { CLASSIC_THEMES, DEFAULT_THEME, type ClassicTheme } from '@chroniques/ui';
import { prepare, readSize } from './tray';
import { VELVET_NAMES, type Velvet } from './velvets';

/** What to roll, as it was typed. */
export interface Formula { text: string; mode: RollMode }

export type { Language };
/** One of the six gems, or the colours that a set comes with. */
export type DiceColor = GemName | 'own';
export const DICE_COLORS: readonly DiceColor[] = ['own', ...GEM_NAMES];

export interface Settings {
  /** That of the panel. The box keeps its wood and its velvet. */
  theme: ClassicTheme;
  velvet: Velvet;
  set: DiceSetId;
  color: DiceColor;
  language: Language;
  size: number;
  instant: boolean;
  effects: boolean;
}

export interface Favorite extends Formula {
  id: number;
  /** Empty when the formula says it all. */
  label: string;
}

export interface Entry extends Formula {
  time: number;
  total: number;
  /** The first history only kept the formula and the total. Never roll again to fill in a gap. */
  detail?: Pick<RolledDice, 'dice' | 'modifier'>;
}

export const LONGEST_HISTORY = 30;
export const MOST_FAVORITES = 24;
const LONGEST_LABEL = 40;
const FIRST_FORMULA: Formula = { text: 'd20', mode: 'normal' };

export function load(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(`chroniques-dice.${key}`) ?? 'null');
  } catch { return null; }
}
export function save(key: string, value: unknown) {
  try { localStorage.setItem(`chroniques-dice.${key}`, JSON.stringify(value)); } catch { /* Private storage may be disabled. */ }
}

const fieldsOf = (stored: unknown) => (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>;

/** Whatever was stored, by this version or by an earlier one. */
export function readSettings(stored: unknown, prefersStillness = false): Settings {
  const source = fieldsOf(stored);
  return {
    theme: CLASSIC_THEMES.find(({ value }) => value === source.theme)?.value ?? DEFAULT_THEME,
    velvet: VELVET_NAMES.find((name) => name === source.velvet) ?? 'emerald',
    set: DICE_SETS.find(({ id }) => id === source.set)?.id ?? 'gems',
    color: DICE_COLORS.find((color) => color === source.color) ?? 'own',
    language: source.language === 'en' || source.language === 'fr' ? source.language : firstLanguage(),
    size: readSize(source.size),
    instant: typeof source.instant === 'boolean' ? source.instant : prefersStillness,
    effects: source.effects !== false,
  };
}

const MODES: readonly unknown[] = ['normal', 'avantage', 'desavantage'];

/** Null when it cannot be rolled any more. */
function readRoll(stored: unknown): Formula | null {
  const { text, mode } = fieldsOf(stored);
  if (typeof text !== 'string' || !MODES.includes(mode)) return null;
  return prepare(text, mode as RollMode) ? { text, mode: mode as RollMode } : null;
}

export const readFormula = (stored: unknown): Formula => readRoll(stored) ?? FIRST_FORMULA;

function readDetail(stored: unknown): Entry['detail'] {
  const { dice, modifier } = fieldsOf(stored);
  if (!Number.isFinite(modifier) || !Array.isArray(dice)) return undefined;
  const isWhole = dice.every((die: RolledDie) => Number.isInteger(die?.sides) && Number.isInteger(die.value)
    && typeof die.dropped === 'boolean' && (die.former === undefined || (Array.isArray(die.former) && die.former.every(Number.isInteger))));
  return isWhole ? { dice, modifier: modifier as number } : undefined;
}

export function readHistory(stored: unknown): Entry[] {
  if (!Array.isArray(stored)) return [];
  return stored.flatMap((item: unknown): Entry[] => {
    const { time, total, detail } = fieldsOf(item);
    const roll = readRoll(item);
    if (!roll || !Number.isFinite(time) || !Number.isFinite(total)) return [];
    return [{
      ...roll, time: time as number, total: total as number, detail: readDetail(detail),
    }];
  }).slice(0, LONGEST_HISTORY);
}

export const criticalIn = ({ detail }: Entry) => (detail ? criticalOf(detail) : null);

export function readFavorites(stored: unknown): Favorite[] {
  if (!Array.isArray(stored)) return [];
  return stored.flatMap((item: unknown): Favorite[] => {
    const { id, label } = fieldsOf(item);
    const roll = readRoll(item);
    return roll && Number.isFinite(id) ? [{ ...roll, id: id as number, label: typeof label === 'string' ? label.slice(0, LONGEST_LABEL) : '' }] : [];
  }).slice(0, MOST_FAVORITES);
}

/** The same dice, however they were typed. */
export function isSameRoll(one: Formula, other: Formula) {
  const [first, second] = [prepare(one.text, one.mode), prepare(other.text, other.mode)];
  return !!first && first.formula === second?.formula && first.mode === second.mode;
}

/** Keeps a roll, or lets it go when it was kept already. */
export function toggleFavorite(favorites: readonly Favorite[], roll: Formula, id: number): Favorite[] {
  const others = favorites.filter((favorite) => !isSameRoll(favorite, roll));
  if (others.length < favorites.length) return others;
  return prepare(roll.text, roll.mode) && favorites.length < MOST_FAVORITES ? [...favorites, { ...roll, id, label: '' }] : [...favorites];
}

/** One that was let go, and the place it had. */
export interface Removed {
  favorite: Favorite;
  index: number;
}

/** Back where it was, with its name, unless the same roll was kept again meanwhile. */
export const putBack = (favorites: readonly Favorite[], { favorite, index }: Removed): Favorite[] => (
  favorites.length >= MOST_FAVORITES || favorites.some((other) => isSameRoll(other, favorite))
    ? [...favorites]
    : [...favorites.slice(0, index), favorite, ...favorites.slice(index)]);

export const nameFavorite = (favorites: readonly Favorite[], id: number, label: string): Favorite[] => favorites
  .map((favorite) => (favorite.id === id ? { ...favorite, label: label.slice(0, LONGEST_LABEL) } : favorite));
