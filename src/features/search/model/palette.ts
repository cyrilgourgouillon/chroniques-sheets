import { expressionRequest, MAX_DICE_PER_ROLL } from '@/features/dice/model';
import { t } from '@/shared/i18n';
import { readHitPoints } from '@/shared/sheet/model';
import { additionEntries, amountEntries } from './paletteAmounts';
import { commandEntries, type PaletteContext } from './paletteCommands';
import { readPaletteQuery } from './paletteQuery';
import { sheetEntries } from './paletteSheet';
import type { PaletteEntry } from './paletteTypes';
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
    const byTitle = fuzzyScore(query, entry.title);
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
      const request = expressionRequest(query.expression, { mode: query.mode });
      return answer(request ? [{
        key: 'dice', icon: 'die', kind: t('paletteRoll'), title: request.formula, rank: 0, actions: [{ id: 'roll', label: t('roll'), effect: { type: 'roll', request } }],
      }] : [], t('invalidDiceExpression'));
    }
    case 'amount':
      return answer(amountEntries(data, query.sign, query.amount, query.name), query.amount ? t('paletteNotInBag', { name: query.name }) : t('invalidQuantity'));
    case 'add':
      return answer(additionEntries(data, query.name));
    default: {
      const commands = commandEntries(context);
      if (!query.text) return answer(query.commandsOnly ? commands.filter(({ rank }) => rank < 12) : []);
      return answer(rankEntries(query.commandsOnly ? commands : [...sheetEntries(data, visible, query.mode), ...commands], query.text));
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
    return entry && action ? [{ ...entry, actions: [action, ...entry.actions.filter(({ id }) => id !== actionId)] }] : [];
  });
}

/** Before anything is typed: what was just done, then what the moment calls for. */
export function paletteHome(context: PaletteContext, memories: PaletteMemory[]): PaletteGroup[] {
  const known = [...sheetEntries(context.data, context.visible), ...commandEntries(context)];
  const recent = recall(memories, known, context);
  const taken = new Set(recent.map(({ key }) => key));
  const wanted = (key: string) => known.filter((entry) => entry.key === key);
  const suggested = [
    // Boxes left ticked after a fight do not make it urgent.
    ...(readHitPoints(context.data).current === 0 ? wanted('death-save') : []),
    ...known.filter(({ key }) => key.startsWith('weapon-')).slice(0, 3),
    ...wanted('initiative'),
    ...wanted('command-rest-court'),
    ...wanted('command-combat'),
    ...wanted('command-undo'),
  ].filter(({ key }) => !taken.has(key)).slice(0, MAX_SUGGESTIONS);
  return [
    { title: t('paletteRecent'), entries: recent },
    { title: t('paletteSuggestions'), entries: suggested },
  ].filter(({ entries }) => entries.length > 0);
}
