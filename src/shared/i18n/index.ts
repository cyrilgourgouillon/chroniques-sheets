import { useSyncExternalStore } from 'react';

import { app } from './messages/app';
import { appearance } from './messages/appearance';
import { campaign } from './messages/campaign';
import { character } from './messages/character';
import { characters } from './messages/characters';
import { collection } from './messages/collection';
import { combat } from './messages/combat';
import { common } from './messages/common';
import { companions } from './messages/companions';
import { conditions } from './messages/conditions';
import { dice } from './messages/dice';
import { editing } from './messages/editing';
import { fileActions } from './messages/fileActions';
import { history } from './messages/history';
import { inventory } from './messages/inventory';
import { levelUp } from './messages/levelUp';
import { magic } from './messages/magic';
import { navigation } from './messages/navigation';
import { page } from './messages/page';
import { search } from './messages/search';
import { secrets } from './messages/secrets';
import { session } from './messages/session';
import { settings } from './messages/settings';
import { shortcuts } from './messages/shortcuts';
import { statistics } from './messages/statistics';
import { turn } from './messages/turn';

export type Language = 'fr' | 'en';

const LANGUAGE_KEY = 'chroniques-language';
const listeners = new Set<() => void>();

const readLanguage = (): Language => {
  try {
    return localStorage.getItem(LANGUAGE_KEY) === 'en' ? 'en' : 'fr';
  } catch {
    return 'fr';
  }
};

let language = readLanguage();

const messages = {
  ...app,
  ...appearance,
  ...campaign,
  ...character,
  ...characters,
  ...collection,
  ...combat,
  ...common,
  ...companions,
  ...conditions,
  ...dice,
  ...editing,
  ...fileActions,
  ...history,
  ...inventory,
  ...levelUp,
  ...magic,
  ...navigation,
  ...page,
  ...search,
  ...secrets,
  ...session,
  ...settings,
  ...shortcuts,
  ...statistics,
  ...turn,
};

export type TranslationKey = keyof typeof messages;

export function t(key: TranslationKey, values?: Record<string, string | number>): string {
  const message = messages[key][language];
  return values ? message.replace(/\{(\w+)\}/g, (token, name) => String(values[name] ?? token)) : message;
}

/** The words of both languages, for a search that accepts either. */
export const inBothLanguages = (key: TranslationKey) => `${messages[key].fr} ${messages[key].en}`;

export function setLanguage(nextLanguage: Language) {
  if (nextLanguage === language) return;
  language = nextLanguage;
  try {
    localStorage.setItem(LANGUAGE_KEY, nextLanguage);
  } catch {
    // Language still changes for this session when storage is unavailable.
  }
  listeners.forEach((listener) => listener());
}

export const getLanguage = () => language;

export function useLanguage(): Language {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getLanguage,
    () => 'fr',
  );
}
