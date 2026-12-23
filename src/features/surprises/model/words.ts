import type { WordKeepsake } from '@/features/collection/model/keepsakes';
import { normalized } from '@/shared/utils/normalized';

export interface SpokenWord {
  /** One of the words, or the cry that starts the race. */
  keepsake: WordKeepsake | 'race';
  /** The word that undoes the one of the darkness. */
  isLumos?: true;
}

/** Whole words, in French or in English. */
const WORDS: readonly [pattern: RegExp, word: SpokenWord][] = [
  [/^(?:miaou|miaow|meow)$|^(?:p+s+[\s,.!]*){2,}$/, { keepsake: 'meow' }],
  [/^abracadabra$/, { keepsake: 'abracadabra' }],
  [/^taverne?$/, { keepsake: 'tavern' }],
  [/^mimi(?:que|c)$/, { keepsake: 'mimic' }],
  [/^(?:tricher?|cheat)$/, { keepsake: 'cheat' }],
  [/^dracarys$/, { keepsake: 'dracarys' }],
  [/^nox$/, { keepsake: 'nox' }],
  [/^lumos$/, { keepsake: 'nox', isLumos: true }],
  [/^mellon$/, { keepsake: 'mellon' }],
  [/^yeepee$/, { keepsake: 'yeepee' }],
  [/^42$/, { keepsake: 'answer' }],
  [/^pixel$/, { keepsake: 'dog' }],
];
/** Said in earnest, or not at all: here the punctuation counts. */
const CRY = /^(?:fuyez|run)\s*!{3}$/;
const LONGEST = 40;

/** Only read once the player has pressed Enter: nothing on the way there says that it exists. */
export function readSecretWord(text: string): SpokenWord | null {
  const spoken = normalized(text).trim();
  if (spoken.length > LONGEST) return null;
  if (CRY.test(spoken)) return { keepsake: 'race' };
  return WORDS.find(([pattern]) => pattern.test(spoken.replace(/[\s!?.]+$/, '')))?.[1] ?? null;
}
