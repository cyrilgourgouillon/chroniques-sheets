import { useSyncExternalStore } from 'react';
import type { SheetData } from '../sheet/types';
import { SHEET_FIELD_OF_PREFERENCE } from './formerSheetFields';

/**
 * Comfort settings of this browser, whoever the character is. They are neither
 * part of a sheet nor of its exports: a screen, a hand and an eye do not follow
 * the character to another device.
 */
export interface Preferences {
  reduceMotion: boolean;
  /** The blocks and the windows are dark, with the themes that leave the choice. */
  darkTiles: boolean;
  /** The screen does not turn off while the page shows. */
  keepAwake: boolean;
  /** A letter or a digit on its own does something. Those with Ctrl always work. */
  keyShortcuts: boolean;
  /** Nothing to find, nothing that surprises: only the sheet. What was found is kept, and waits. */
  plainSheet: boolean;
  /** Without them the result shows at once, and what follows about throws no longer matters. */
  animatedDice: boolean;
  dismissDiceOnClick: boolean;
  /** What a natural 20 or a natural 1 sets off. Without it, the die falls and gives its result all the same. */
  criticalEffects: boolean;
  manualDiceThrow: boolean;
  /** On a touch screen, a d20 asks for advantage or disadvantage before it rolls. */
  askRollMode: boolean;
  /** Percentages. The first two only matter when no hand throws the dice. */
  diceThrowPower: number;
  diceSpinPower: number;
  diceSize: number;
}

const STORAGE_KEY = 'perso_preferences';

export const DEFAULT_PREFERENCES: Preferences = {
  reduceMotion: false,
  darkTiles: false,
  keepAwake: false,
  keyShortcuts: true,
  plainSheet: false,
  animatedDice: true,
  dismissDiceOnClick: true,
  criticalEffects: true,
  manualDiceThrow: false,
  askRollMode: true,
  diceThrowPower: 100,
  diceSpinPower: 100,
  diceSize: 100,
};

export const PREFERENCE_LIMITS = {
  diceThrowPower: { min: 0, max: 300 },
  diceSpinPower: { min: 0, max: 300 },
  diceSize: { min: 50, max: 200 },
} as const;

const readFlag = (value: unknown, fallback: boolean) => {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return fallback;
};

function readPercentage(value: unknown, key: keyof typeof PREFERENCE_LIMITS) {
  const { min, max } = PREFERENCE_LIMITS[key];
  const percentage = typeof value === 'string' && value.trim() ? Number(value) : value;
  if (typeof percentage !== 'number' || !Number.isFinite(percentage)) return DEFAULT_PREFERENCES[key];
  return Math.min(max, Math.max(min, Math.round(percentage)));
}

export function normalizePreferences(source: Partial<Record<keyof Preferences, unknown>>): Preferences {
  const flag = (key: Exclude<keyof Preferences, keyof typeof PREFERENCE_LIMITS>) => readFlag(source[key], DEFAULT_PREFERENCES[key]);
  return {
    reduceMotion: flag('reduceMotion'),
    darkTiles: flag('darkTiles'),
    keepAwake: flag('keepAwake'),
    keyShortcuts: flag('keyShortcuts'),
    plainSheet: flag('plainSheet'),
    animatedDice: flag('animatedDice'),
    dismissDiceOnClick: flag('dismissDiceOnClick'),
    criticalEffects: flag('criticalEffects'),
    manualDiceThrow: flag('manualDiceThrow'),
    askRollMode: flag('askRollMode'),
    diceThrowPower: readPercentage(source.diceThrowPower, 'diceThrowPower'),
    diceSpinPower: readPercentage(source.diceSpinPower, 'diceSpinPower'),
    diceSize: readPercentage(source.diceSize, 'diceSize'),
  };
}

function readStored(): Preferences | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    return saved && typeof saved === 'object' ? normalizePreferences(saved) : null;
  } catch {
    return null;
  }
}

const listeners = new Set<() => void>();
let current: Preferences | undefined;

export function getPreferences(): Preferences {
  current ??= readStored() ?? DEFAULT_PREFERENCES;
  return current;
}

function publish(next: Preferences) {
  current = next;
  listeners.forEach((listener) => listener());
}

export function updatePreferences(changes: Partial<Preferences>) {
  const next = normalizePreferences({ ...getPreferences(), ...changes });
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // The preference still applies to this session when storage is unavailable.
  }
  publish(next);
}

/** Once per browser, keeps the settings of the sheet that was in use before the update. */
export function adoptSheetPreferences(sheet: SheetData | undefined) {
  if (!sheet || readStored()) return;
  updatePreferences(Object.fromEntries(
    Object.entries(SHEET_FIELD_OF_PREFERENCE).map(([key, field]) => [key, sheet[field]]),
  ));
}

function subscribe(listener: () => void) {
  const onStorage = ({ key }: StorageEvent) => {
    if (key === STORAGE_KEY || key === null) publish(readStored() ?? DEFAULT_PREFERENCES);
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export const usePreferences = (): Preferences => useSyncExternalStore(subscribe, getPreferences);
