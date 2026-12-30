export type Language = 'fr' | 'en';

/** Where Sheets keeps the language that was picked there. The others follow it the first time that they open. */
export const LANGUAGE_KEY = 'chroniques-language';

const picked = () => {
  try {
    return localStorage.getItem(LANGUAGE_KEY);
  } catch { return null; }
};

/**
 * What an application speaks until somebody picks a language in it: that of Sheets when it was picked there, or else the
 * first one of the browser that we speak. English is the likeliest for whoever reads neither.
 */
export function firstLanguage(): Language {
  const chosen = picked();
  if (chosen === 'fr' || chosen === 'en') return chosen;
  // Outside of a page, such as in a test, nobody is reading.
  if (typeof document === 'undefined') return 'fr';
  const spoken = navigator.languages.map((tag) => tag.slice(0, 2).toLowerCase());
  return spoken.find((language): language is Language => language === 'fr' || language === 'en') ?? 'en';
}
