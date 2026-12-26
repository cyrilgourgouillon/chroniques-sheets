import { useSyncExternalStore } from 'react';

/** The spells at work on the page, whoever cast them. */
interface Magic {
  /** Counts the times. */
  frogs: number;
  fireworks: number;
  isDark: boolean;
  /** Somebody stands before the grave of the character. */
  isMourning: boolean;
  /** Somebody runs away from a very large die. */
  isRacing: boolean;
  /** Somebody piles dice up. */
  isStacking: boolean;
  /** All of the dice are thrown at once. */
  isThrowingAll: boolean;
}

let magic: Magic = {
  frogs: 0, fireworks: 0, isDark: false, isMourning: false, isRacing: false, isStacking: false, isThrowingAll: false,
};
const listeners = new Set<() => void>();

function change(changes: Partial<Magic>) {
  magic = { ...magic, ...changes };
  listeners.forEach((listener) => listener());
}

export const turnIntoFrog = () => change({ frogs: magic.frogs + 1 });
export const launchFireworks = () => change({ fireworks: magic.fireworks + 1 });
export const setNight = (isDark: boolean) => change({ isDark });
export const isNight = () => magic.isDark;
export const setMourning = (isMourning: boolean) => change({ isMourning });
export const setThrowingAll = (isThrowingAll: boolean) => change({ isThrowingAll });
export const setStacking = (isStacking: boolean) => change({ isStacking });
export const setRacing = (isRacing: boolean) => change({ isRacing });

export const useMagic = () => useSyncExternalStore((listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
}, () => magic);
