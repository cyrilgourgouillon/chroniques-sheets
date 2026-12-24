import {
  allowsAdvantage, canRepeat, expressionRequest, MAX_DICE_PER_ROLL, targetText, type RollRequest,
} from '@/features/dice/model';
import { afterAttack } from '@/features/combat/model';
import { t } from '@/shared/i18n';
import { readHitPoints } from '@/shared/sheet/model';
import { additionEntries, amountEntries, exactHitPointEntry } from './paletteAmounts';
import { exchangeEntries } from './paletteCoins';
import { commandEntries, type PaletteContext } from './paletteCommands';
import { factEntries } from './paletteFacts';
import { lookNamed } from './paletteLooks';
import { noteEntries } from './paletteNotes';
import { readPaletteQuery, type RollOptions } from './paletteQuery';
import { hitDieEntry, namesSlots } from './paletteReserves';
import { sheetEntries } from './paletteSheet';
import { exhaustionEntries, namesStateList, stateEntries } from './paletteStates';
import { effectEntries } from './paletteTurn';
import type { PaletteAction, PaletteEntry } from './paletteTypes';
import {
  fuzzyScore, normalized, sentenceContaining, wordsOf,
} from './search';

const MAX_RESULTS = 9;
const MAX_SUGGESTIONS = 7;
const SHORTEST_TEXT_SEARCH = 3;

const INVALID_DICE = {
  limit: () => t('diceLimit', { count: MAX_DICE_PER_ROLL }),
  invalid: () => t('invalidDiceExpression'),
  reference: () => t('diceExpressionReference'),
};

export interface PaletteGroup {
  title?: string;
  entries: PaletteEntry[];
}

/** Brings forward the action the player named: `dégâts épée` rolls the damage, `voir bouclier` opens the row. */
function withNamedActionFirst(entry: PaletteEntry, query: string): PaletteEntry {
  const title = normalized(entry.title);
  const named = wordsOf(query).filter((word) => word.length > 2 && !title.includes(word));
  const wanted = entry.actions.find(({ label }) => named.some((word) => normalized(label).startsWith(word)));
  if (!wanted || wanted === entry.actions[0]) return entry;
  return { ...entry, actions: [wanted, ...entry.actions.filter((action) => action !== wanted)] };
}

/** The title counts most, then the other words and the actions, and a long description comes last. */
function rankEntries(entries: PaletteEntry[], query: string): PaletteEntry[] {
  const needle = normalized(query).trim();
  return entries.map((entry) => {
    if (entry.aliases?.includes(needle)) return { entry, score: -1 };
    // A theme or some dice may be called like something of the sheet, which matters more.
    const byTitle = fuzzyScore(query, entry.title) + (entry.look ? 1 : 0);
    const byWords = fuzzyScore(query, `${entry.title} ${entry.words ?? ''} ${entry.actions.map(({ label }) => label).join(' ')}`) + 2;
    const score = Math.min(byTitle, byWords);
    if (Number.isFinite(score)) return { entry: withNamedActionFirst(entry, query), score };
    const inText = needle.length >= SHORTEST_TEXT_SEARCH && entry.text && normalized(entry.text).includes(needle);
    return inText ? { entry: { ...entry, detail: sentenceContaining(entry.text ?? '', query) }, score: 20 } : { entry, score: Infinity };
  })
    .filter(({ score }) => Number.isFinite(score))
    .sort((left, right) => left.score - right.score || left.entry.rank - right.entry.rank)
    .slice(0, MAX_RESULTS)
    .map(({ entry }) => entry);
}

/** The same roll with a difficulty to reach, or several times over. Null when it makes no sense for it. */
function withOptions(request: RollRequest, { target, repeat }: RollOptions): RollRequest | null {
  if (target && !allowsAdvantage(request.expression)) return null;
  if (repeat && !canRepeat(request, repeat)) return null;
  const named = (name: string) => (repeat && name ? t('timesNamed', { name, count: repeat }) : name);
  return {
    ...request, label: named(request.label), name: named(request.name || request.formula), ...(target ? { target } : {}), ...(repeat ? { repeat } : {}),
  };
}

const optionsRefused = ({ target }: RollOptions) => t(target ? 'paletteTargetNeedsCheck' : 'paletteTooManyDice');

/** `athlétisme dd 15`, `rapière x3`: only what can be rolled that way is left. */
function optionEntries(entries: PaletteEntry[], options: RollOptions, data: PaletteContext['data']): PaletteEntry[] {
  const { target, repeat } = options;
  if (!target && !repeat) return entries;
  return entries.flatMap((entry) => {
    const rolls = entry.actions.flatMap((action): PaletteAction[] => {
      if (action.effect.type !== 'roll') return [];
      const { request, afterRoll } = action.effect;
      // A series has no single total to give to what follows a roll, but it still shoots its arrows.
      if (repeat && afterRoll && request.weapon === undefined) return [];
      const next = withOptions(request, options);
      return next ? [{
        ...action, label: repeat ? t('timesNamed', { name: action.id === 'both' ? t('paletteAttack') : action.label, count: repeat }) : action.label, effect: { type: 'roll', request: next, afterRoll: request.weapon === undefined ? afterRoll : afterAttack(data, next) },
      }] : [];
    });
    // A series of attacks comes with its damage.
    const both = repeat ? rolls.filter(({ id }) => id === 'both') : [];
    const actions = both.length ? both : rolls;
    return actions.length ? [{ ...entry, detail: [target && targetText(target), entry.detail].filter(Boolean).join(' · '), actions }] : [];
  });
}

/** The whole list of the themes, or of the dice, after what the sheet has under that very name: a set of dice is also a thing one carries. */
function lookEntries(text: string, commands: PaletteEntry[], known: () => PaletteEntry[]): PaletteEntry[] {
  const asked = lookNamed(text);
  if (!asked) return [];
  const looks = commands.filter(({ look }) => look?.kind === asked);
  const named = known().filter(({ title }) => normalized(title).includes(normalized(text).trim()));
  // They are all of the same kind, which the player has just typed.
  return looks.length ? [...rankEntries(named, text), ...looks.map((entry) => ({ ...entry, kind: '' }))] : [];
}

/** What the typed text can do right now. `message` says why nothing can. */
export function paletteResults(input: string, context: PaletteContext): { entries: PaletteEntry[]; message: string } {
  const { data, visible } = context;
  const query = readPaletteQuery(input, data);
  const answer = (entries: PaletteEntry[], message = t('paletteNothing')) => ({ entries, message: entries.length ? '' : message });
  switch (query.type) {
    case 'empty':
      return { entries: [], message: '' };
    case 'invalid-dice':
      return answer([], INVALID_DICE[query.reason]());
    case 'dice': {
      const plain = expressionRequest(query.expression, { mode: query.options.mode });
      const request = plain && withOptions(plain, query.options);
      return answer(request ? [{
        key: 'dice', icon: 'die', kind: t('paletteRoll'), title: request.name || request.formula, detail: request.target && targetText(request.target), rank: 0, actions: [{ id: 'roll', label: t('roll'), effect: { type: 'roll', request } }],
      }] : [], plain ? optionsRefused(query.options) : t('invalidDiceExpression'));
    }
    case 'hit-points':
      return answer([exactHitPointEntry(data, query.points)]);
    case 'exchange':
      return answer(exchangeEntries(data, query.amount, query.from, query.to));
    case 'amount':
      if (namesSlots(query.name)) return answer(amountEntries(data, query.sign, query.amount, query.name), t(query.sign > 0 ? 'paletteNothingSpent' : 'paletteNothingLeft'));
      if (namesStateList(query.name)) return answer(amountEntries(data, query.sign, query.amount, query.name), t('paletteNoState'));
      return answer(amountEntries(data, query.sign, query.amount, query.name), query.amount ? t('paletteNotInBag', { name: query.name }) : t('invalidQuantity'));
    case 'add':
      return answer(additionEntries(data, query.name));
    default: {
      const commands = commandEntries(context);
      if (!query.text) return answer(query.commandsOnly ? commands.filter(({ rank }) => rank < 12) : []);
      const looks = lookEntries(query.text, commands, () => (query.commandsOnly ? [] : sheetEntries(data, visible)));
      if (looks.length) return answer(looks);
      const found = rankEntries(query.commandsOnly ? commands : [...sheetEntries(data, visible, query.options.mode), ...factEntries(data), ...hitDieEntry(data), ...stateEntries(data), ...commands], query.text);
      return answer([...(query.commandsOnly ? [] : [...noteEntries(input), ...effectEntries(data, input), ...exhaustionEntries(data, input)]), ...optionEntries(found, query.options, data)], found.length ? optionsRefused(query.options) : undefined);
    }
  }
}

/** A thing already done in this session, to be offered again with today's numbers. */
export interface PaletteMemory {
  query: string;
  entryKey: string;
  actionId: string;
}

function recall(memories: PaletteMemory[], known: PaletteEntry[], context: PaletteContext) {
  return memories.flatMap(({ query, entryKey, actionId }) => {
    const entry = known.find(({ key }) => key === entryKey) ?? paletteResults(query, context).entries.find(({ key }) => key === entryKey);
    const action = entry?.actions.find(({ id }) => id === actionId);
    return entry && action && !entry.isWorn ? [{ ...entry, actions: [action, ...entry.actions.filter(({ id }) => id !== actionId)] }] : [];
  });
}

/** Before anything is typed: what was just done, then what the moment calls for. */
export function paletteHome(context: PaletteContext, memories: PaletteMemory[]): PaletteGroup[] {
  const known = [...sheetEntries(context.data, context.visible), ...hitDieEntry(context.data), ...stateEntries(context.data), ...commandEntries(context)];
  const recent = recall(memories, known, context);
  const taken = new Set(recent.map(({ key }) => key));
  const wanted = (key: string) => known.filter((entry) => entry.key === key);
  const suggested = [
    // Boxes left ticked after a fight do not make it urgent.
    ...(readHitPoints(context.data).current === 0 ? wanted('death-save') : []),
    ...wanted('command-turn'),
    ...known.filter(({ key }) => key.startsWith('weapon-')).slice(0, 3),
    ...wanted('initiative'),
    ...wanted('command-rest-court'),
    ...wanted('command-undo'),
  ].filter(({ key }) => !taken.has(key)).slice(0, MAX_SUGGESTIONS);
  return [
    { title: t('paletteRecent'), entries: recent },
    { title: t('paletteSuggestions'), entries: suggested },
  ].filter(({ entries }) => entries.length > 0);
}
