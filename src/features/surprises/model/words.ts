import { WORD_KEEPSAKES, type WordKeepsake } from '@/features/collection/model/keepsakes';
import { isWrittenCode } from '@/features/collection/model/secret';
import { isNoDie } from '@/features/dice/model/noDie';
import { normalized } from '@/shared/utils/normalized';

export interface SpokenWord {
  /** One of the words, the cry that starts the race, a die that does not exist, one that everybody has forgotten, or the old code. */
  keepsake: WordKeepsake | 'race' | 'nothing' | 'forgotten' | 'code';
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
  [/^(?:insulte(?:[ -]moi)?|insult(?: me)?)$/, { keepsake: 'insult' }],
  // Under the dust or at the bottom of the drawer: what counts is to go and look.
  [/^(?:fouill(?:er?|ez)|dig|search|look|rummage)\b[a-z -]*\b(?:poussiere|tiroir|dust|drawer)s?$/, { keepsake: 'forgotten' }],
];
/** Said in earnest, or not at all: here the punctuation counts. */
const CRY = /^(?:fuyez|run)\s*!{3}$/;
const LONGEST = 40;

/** Those that the notebook keeps as words. */
export const isWord = (keepsake: SpokenWord['keepsake']): keepsake is WordKeepsake => WORD_KEEPSAKES.some((word) => word === keepsake);

/** Only read once the player has pressed Enter: nothing on the way there says that it exists. */
export function readSecretWord(text: string): SpokenWord | null {
  // Written in full, it is longer than any word.
  if (isWrittenCode(text)) return { keepsake: 'code' };
  const spoken = normalized(text).trim();
  if (spoken.length > LONGEST) return null;
  if (CRY.test(spoken)) return { keepsake: 'race' };
  if (isNoDie(text)) return { keepsake: 'nothing' };
  return WORDS.find(([pattern]) => pattern.test(spoken.replace(/[\s!?.]+$/, '')))?.[1] ?? null;
}
