import type { SheetData } from '../../../shared/sheet/types';
import {
  readDiceExpression, withSheetValues, type DiceExpressionError, type RollMode, type RollTarget,
} from '../../dice/model/index';
import type { Coin } from '../../../shared/sheet/currency';
import { coinNamed } from './paletteCoins';
import { normalized } from './search';

// `name` keys are quoted: bare, the Babel parser takes them for the global of that name.

/** What the player typed, once understood. Nobody has to learn a syntax: each form is how it would be said or written down. */
export type PaletteQuery =
  | { type: 'empty' }
  /** `2d6+3`, `d20+5 av`, `1d8+{{dex}}` */
  | { type: 'dice'; expression: string; options: RollOptions }
  | { type: 'invalid-dice'; reason: Exclude<DiceExpressionError, 'other'> }
  /** `pv 35`, `35 pv`, `=35`: where the hit points stand. */
  | { type: 'hit-points'; points: number }
  /** `-12`, `-12 feu`, `-12/2`, `+8 pv`, `+10 po`, `-1 potion`, `dégâts 12` */
  | { type: 'amount'; sign: 1 | -1; amount: number; 'name': string }
  /** `15 pa`, `20 po en pp`: what coins are worth in others. */
  | { type: 'exchange'; amount: number; from: Coin; to: Coin | null }
  /** `+ sort boule de feu`, `ajouter potion 3` */
  | { type: 'add'; 'name': string }
  /** Anything else, or `>` to look among the commands only. */
  | { type: 'text'; text: string; options: RollOptions; commandsOnly: boolean };

/** What can follow a roll: `av`, `dd 15`, `ca 14`, `x3`. */
export interface RollOptions {
  mode: RollMode;
  target?: RollTarget;
  repeat?: number;
}

const MODE_WORDS: Record<string, RollMode> = {
  av: 'avantage',
  adv: 'avantage',
  avantage: 'avantage',
  advantage: 'avantage',
  dv: 'desavantage',
  dis: 'desavantage',
  desav: 'desavantage',
  desavantage: 'desavantage',
  disadvantage: 'desavantage',
};

/** Verbs that already say which number they change. */
const HIT_POINT_VERBS: Record<string, { sign: 1 | -1; 'name': string }> = {
  degat: { sign: -1, name: 'pv' },
  degats: { sign: -1, name: 'pv' },
  damage: { sign: -1, name: 'pv' },
  dmg: { sign: -1, name: 'pv' },
  blessure: { sign: -1, name: 'pv' },
  soin: { sign: 1, name: 'pv' },
  soins: { sign: 1, name: 'pv' },
  soigner: { sign: 1, name: 'pv' },
  heal: { sign: 1, name: 'pv' },
  temp: { sign: 1, name: 'temp' },
  temporaires: { sign: 1, name: 'temp' },
};

/** `nouveau tour`, `nouveau personnage`: the app starts these, they are no things to put in the bag. */
const ADD_VERB = /^(?!(?:nouveau|nouvelle|new)\s+(?:tour|turn|round|perso(?:nnage)?|fiche|character|sheet|s[ée]ance|session)$)(?:ajouter|ajoute|nouveau|nouvelle|nouvel|add|new)\s+(.*)$/i;
const REMOVE_VERB = /^(?:retirer|retire|enlever|remove)\s+(?:(\d+)\s+)?(\D.*)$/i;
const SIGNED = /^([+\-−–])\s*(\d+)?\s*(.*)$/;

const TARGET = /^(.*\S)\s+(dd|dc|ca|ac)\s*(\d{1,2})$/is;
const REPEAT = /^(.*\S)\s*(?:\s[x×]\s*([2-9])|\s([2-9])\s*[x×])$/is;
const REPEAT_FIRST = /^([2-9])\s*[x×]\s+(\S.*)$/is;

/** Takes what follows the roll, in any order, and leaves its name. */
function takeOptions(input: string): { text: string; options: RollOptions } {
  const first = REPEAT_FIRST.exec(input);
  let text = first ? first[2] : input;
  const options: RollOptions = { mode: 'normal', ...(first ? { repeat: Number(first[1]) } : {}) };
  for (;;) {
    const target = TARGET.exec(text);
    const repeat = REPEAT.exec(text);
    const last = /^(.*\S)\s+(\S+)$/s.exec(text);
    const mode = last && MODE_WORDS[normalized(last[2])];
    if (target && !options.target) {
      options.target = { kind: /^d/i.test(target[2]) ? 'difficulty' : 'armor', value: Number(target[3]) };
      [, text] = target;
    } else if (repeat && !options.repeat) {
      options.repeat = Number(repeat[2] ?? repeat[3]);
      [, text] = repeat;
    } else if (last && mode && options.mode === 'normal') {
      options.mode = mode;
      [, text] = last;
    } else return { text, options };
  }
}

/** `lancer 2d6`, `jette un d20`: the dice are enough. */
const THROW_VERB = /^(?:lancer?|jeter?|jette|roll|throw)\s+(?:une?\s+|an?\s+)?/i;

const HIT_POINTS = /^(?:(?:pv|hp|points? de vie|hit points?)\s*[=:]?\s*|=\s*)(\d+)$|^(\d+)\s*(?:pv|hp)$/;

function readVerb(text: string): PaletteQuery | null {
  const match = /^(\D+?)\s*(\d+)(?:\s*(\D.*)?)$/s.exec(text) ?? /^(\d+)\s*(\D+)$/.exec(text);
  if (!match) return null;
  const [word, number, rest = ''] = /^\d/.test(match[1]) ? [match[2], match[1]] : [match[1], match[2], match[3]];
  const verb = HIT_POINT_VERBS[normalized(word).trim()];
  if (!verb || (rest && verb.sign > 0)) return null;
  return {
    type: 'amount', sign: verb.sign, amount: Number(number), name: rest.trim() || verb.name,
  };
}

const COINS = /^(\d{1,6})\s*([^\d\s]+)(?:\s*(?:\s(?:en|vers|in|to)\s|=|→)\s*([^\d\s]+))?$/i;

function readCoins(text: string): PaletteQuery | null {
  const [, amount, from, to] = COINS.exec(text) ?? [];
  const [paid, wanted] = [coinNamed(from ?? ''), coinNamed(to ?? '')];
  if (!paid || !Number(amount) || (to && !wanted)) return null;
  return {
    type: 'exchange', amount: Number(amount), from: paid, to: wanted ?? null,
  };
}

export function readPaletteQuery(input: string, data: SheetData = {}): PaletteQuery {
  const raw = input.trim();
  if (!raw) return { type: 'empty' };
  if (raw.startsWith('>')) {
    return {
      type: 'text', text: raw.slice(1).trim(), options: { mode: 'normal' }, commandsOnly: true,
    };
  }

  // `12 dégâts` starts like a number of dice.
  const verb = readVerb(raw);
  if (verb) return verb;
  const coins = readCoins(raw);
  if (coins) return coins;

  const readDice = (typed: string): PaletteQuery | null => {
    const thrown = takeOptions(typed);
    const expression = withSheetValues(thrown.text, data);
    const read = readDiceExpression(expression);
    if ('expression' in read) return { type: 'dice', expression, options: thrown.options };
    return read.error === 'other' ? null : { type: 'invalid-dice', reason: read.error };
  };
  const dice = readDice(raw) ?? (THROW_VERB.test(raw) ? readDice(raw.replace(THROW_VERB, '')) : null);
  if (dice) return dice;

  const points = HIT_POINTS.exec(normalized(raw));
  if (points) return { type: 'hit-points', points: Number(points[1] ?? points[2]) };

  const signed = SIGNED.exec(raw);
  if (signed) {
    const [, sign, number, name] = signed;
    if (sign === '+' && !number) return { type: 'add', name: name.trim() };
    if (number || name.trim()) {
      return {
        type: 'amount', sign: sign === '+' ? 1 : -1, amount: number ? Number(number) : 1, name: name.trim(),
      };
    }
  }
  const addition = ADD_VERB.exec(raw);
  if (addition) return { type: 'add', name: addition[1].trim() };
  const removal = REMOVE_VERB.exec(raw);
  if (removal) {
    return {
      type: 'amount', sign: -1, amount: Number(removal[1] ?? 1), name: removal[2].trim(),
    };
  }
  const { text, options } = takeOptions(raw);
  return {
    type: 'text', text, options, commandsOnly: false,
  };
}
