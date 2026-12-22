import type { SheetData } from '../../../shared/sheet/types';
import {
  readDiceExpression, withSheetValues, type DiceExpressionError, type RollMode,
} from '../../dice/model/index';
import { normalized } from './search';

// `name` keys are quoted: bare, the Babel parser takes them for the global of that name.

/** What the player typed, once understood. Nobody has to learn a syntax: each form is how it would be said or written down. */
export type PaletteQuery =
  | { type: 'empty' }
  /** `2d6+3`, `d20+5 av`, `1d8+{{dex}}` */
  | { type: 'dice'; expression: string; mode: RollMode }
  | { type: 'invalid-dice'; reason: Exclude<DiceExpressionError, 'other'> }
  /** `-12`, `+8 pv`, `+10 po`, `-1 potion`, `dégâts 12` */
  | { type: 'amount'; sign: 1 | -1; amount: number; 'name': string }
  /** `+ sort boule de feu`, `ajouter potion 3` */
  | { type: 'add'; 'name': string }
  /** Anything else, or `>` to look among the commands only. */
  | { type: 'text'; text: string; mode: RollMode; commandsOnly: boolean };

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

const ADD_VERB = /^(?:ajouter|ajoute|nouveau|nouvelle|nouvel|add|new)\s+(.*)$/i;
const REMOVE_VERB = /^(?:retirer|retire|enlever|remove)\s+(?:(\d+)\s+)?(\D.*)$/i;
const SIGNED = /^([+\-−–])\s*(\d+)?\s*(.*)$/;

function takeMode(text: string): { text: string; mode: RollMode } {
  const match = /^(.*\S)\s+(\S+)$/s.exec(text);
  const mode = match && MODE_WORDS[normalized(match[2])];
  return match && mode ? { text: match[1], mode } : { text, mode: 'normal' };
}

function readVerb(text: string): PaletteQuery | null {
  const match = /^(\D+?)\s*(\d+)$/.exec(text) ?? /^(\d+)\s*(\D+)$/.exec(text);
  if (!match) return null;
  const [word, number] = /^\d/.test(match[1]) ? [match[2], match[1]] : [match[1], match[2]];
  const verb = HIT_POINT_VERBS[normalized(word).trim()];
  return verb ? { type: 'amount', ...verb, amount: Number(number) } : null;
}

export function readPaletteQuery(input: string, data: SheetData = {}): PaletteQuery {
  const raw = input.trim();
  if (!raw) return { type: 'empty' };
  if (raw.startsWith('>')) {
    return {
      type: 'text', text: raw.slice(1).trim(), mode: 'normal', commandsOnly: true,
    };
  }

  const { text, mode } = takeMode(raw);
  const expression = withSheetValues(text, data);
  const dice = readDiceExpression(expression);
  if ('expression' in dice) return { type: 'dice', expression, mode };
  if (dice.error !== 'other') return { type: 'invalid-dice', reason: dice.error };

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
  const verb = readVerb(raw);
  if (verb) return verb;
  const addition = ADD_VERB.exec(raw);
  if (addition) return { type: 'add', name: addition[1].trim() };
  const removal = REMOVE_VERB.exec(raw);
  if (removal) {
    return {
      type: 'amount', sign: -1, amount: Number(removal[1] ?? 1), name: removal[2].trim(),
    };
  }
  return {
    type: 'text', text, mode, commandsOnly: false,
  };
}
