import type { Language } from '@chroniques/portrait';

export type Translate = (fr: string, en: string) => string;
export const translateIn = (language: Language): Translate => (fr, en) => (language === 'fr' ? fr : en);
