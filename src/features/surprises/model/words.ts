import { WORD_KEEPSAKES, type WordKeepsake } from '@/features/collection/model/keepsakes';
import { isWrittenCode } from '@/features/collection/model/secret';
import { isNoDie } from '@/features/dice/model/noDie';
import { normalized } from '@/shared/utils/normalized';

export interface SpokenWord {
  /** One of the words, the cry that starts the race, a tower to build, a die that does not exist, one that everybody has forgotten, or the old code. */
  keepsake: WordKeepsake | 'race' | 'nothing' | 'everyDie' | 'tower' | 'forgotten' | 'code';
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
  // How many dice? In two words at least: one alone may be looking for something else.
  [/^(?:tous,? (?:sans exception|autant qu['’ ]ils sont)|(?:(?:lance|jette)[rz]?|jete[rz])[ -]les[ -]tous|(?:(?:(?:lance|jette)[rz]?|jete[rz]) )?tous (?:les|mes) des)$/, { keepsake: 'everyDie' }],
  [/^(?:(?:every|each)(?: single)? one of them|all of them|(?:roll|throw) them all|(?:(?:roll|throw) )?(?:all (?:the|my|of my|of the) dice|every (?:single )?die))$/, { keepsake: 'everyDie' }],
  [/^(?:(?:la )?tours? de des?|empile[rz]?(?: (?:les|des|mes) des)?|(?:the )?dice tower|stack(?: (?:(?:the|my) )?dice)?)$/, { keepsake: 'tower' }],
  // What the last line of the help says, or any way to go and read there.
  [/^(?:li(?:re|s|sez|t)|regarde[rz]?|read|look)\b[a-z -]*\b(?:marge|margin)s?$/, { keepsake: 'forgotten' }],
  // What it said before: under the dust, or at the bottom of the drawer.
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

/** With an exclamation mark at its end, a word is meant as such, whatever the sheet has under that name. */
export const isInsistent = (text: string) => text.trimEnd().endsWith('!') && readSecretWord(text) !== null;
