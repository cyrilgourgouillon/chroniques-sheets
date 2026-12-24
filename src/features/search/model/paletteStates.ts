import {
  characterStates, CONDITIONS, effectState, exhaustionLevel, hasCondition, MAX_EXHAUSTION, withCondition, withExhaustion,
} from '@/features/character/model';
import { inBothLanguages, t } from '@/shared/i18n';
import { concentrationSpell, endConcentration, withRounds } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import type { PaletteEntry } from './paletteTypes';
import { normalized } from './search';

const SHORTEST_NAME = 3;

const entry = (id: string, title: string, message: string, change: (data: SheetData) => SheetData, more: Partial<PaletteEntry> = {}): PaletteEntry => ({
  key: `state-${id}`,
  icon: 'heart',
  kind: t('states'),
  title,
  rank: 9,
  actions: [{ id: 'apply', label: t('paletteApply'), effect: { type: 'change', change, message } }],
  ...more,
});

const refused = (state: PaletteEntry, detail: string): PaletteEntry => ({ ...state, detail, actions: state.actions.map((action) => ({ ...action, disabled: true })) });

function conditionEntry(data: SheetData, { value, labelKey, effectKey }: (typeof CONDITIONS)[number], isActive: boolean, rounds: number | null = null): PaletteEntry {
  const name = [t(labelKey), rounds && t(rounds === 1 ? 'oneRound' : 'roundCount', { count: rounds })].filter(Boolean).join(', ');
  const title = t(isActive ? 'paletteAddState' : 'paletteRemoveState', { name });
  const state = entry(value, title, title, (sheet) => (isActive ? withRounds(withCondition(sheet, value, true), value, rounds) : withCondition(sheet, value, false)), { detail: t(effectKey), words: `${inBothLanguages(labelKey)} ${inBothLanguages('states')}` });
  return hasCondition(data, value) === isActive && !rounds ? refused(state, t(isActive ? 'paletteStateAlready' : 'paletteStateNever')) : state;
}

function exhaustionEntry(data: SheetData, change: 1 | -1): PaletteEntry {
  const before = exhaustionLevel(data);
  const after = Math.min(MAX_EXHAUSTION, Math.max(0, before + change));
  const title = `${change > 0 ? '+1' : '−1'} ${t('exhaustion').toLocaleLowerCase()}`;
  const state = entry('exhaustion', title, `${title} : ${before} → ${after}`, (sheet) => withExhaustion(sheet, exhaustionLevel(sheet) + change), { detail: `${before} → ${after}`, words: inBothLanguages('exhaustion') });
  return before === after ? refused(state, t(change > 0 ? 'paletteStateAlready' : 'paletteStateNever')) : state;
}

/** `épuisement 2`: where it stands, and not by how much it changes. */
export function exhaustionEntries(data: SheetData, input: string): PaletteEntry[] {
  const [, name, level] = /^(\D+?)\s*(?:niveau|level)?\s*(\d)$/.exec(normalized(input).trim()) ?? [];
  if (!name || Number(level) > MAX_EXHAUSTION || !normalized(inBothLanguages('exhaustion')).split(' ').includes(name)) return [];
  const [before, after] = [exhaustionLevel(data), Number(level)];
  const title = `${t('exhaustion')} ${after}`;
  const state = entry('exhaustion-level', title, `${t('exhaustion')} : ${before} → ${after}`, (sheet) => withExhaustion(sheet, after), { detail: `${before} → ${after}`, rank: 0 });
  return [before === after ? refused(state, t('paletteStateAlready')) : state];
}

/** Each condition, to be taken or let go, and the concentration when there is one. */
export function stateEntries(data: SheetData): PaletteEntry[] {
  const spell = concentrationSpell(data);
  return [
    ...(spell ? [entry('concentration', t('stopConcentratingOn', { name: spell }), t('paletteConcentrationStopped', { spell }), endConcentration, { words: `${inBothLanguages('concentration')} lacher rompre stop drop end` })] : []),
    ...CONDITIONS.map((condition) => conditionEntry(data, condition, !hasCondition(data, condition.value))),
    exhaustionEntry(data, 1),
  ];
}

/** `état`, `états`, `condition`: the player wants to choose from the list. */
const ANY_STATE = /^(?:un |une |a |an )?(?:etats?|conditions?)(?:\s+|$)/;

export const namesStateList = (name: string) => ANY_STATE.test(normalized(name).trim());

/** Those that can be taken, or those that can be let go. */
const offeredEntries = (data: SheetData, isActive: boolean): PaletteEntry[] => [
  ...CONDITIONS.filter(({ value }) => hasCondition(data, value) !== isActive).map((condition) => conditionEntry(data, condition, isActive)),
  ...(isActive || exhaustionLevel(data) ? [exhaustionEntry(data, isActive ? 1 : -1)] : []),
];

const ROUNDS = /\s+(\d{1,3})(?:\s*(?:tours?|rounds?))?$/;

/** `+empoisonné`, `+empoisonné 3`, `-à terre`, `-épuisement`, `-bénédiction`, or their first letters. `+état` and `-état` list them. */
export function namedStateEntries(data: SheetData, name: string, isActive: boolean): PaletteEntry[] {
  const text = normalized(name).trim();
  const rounds = isActive ? Number(ROUNDS.exec(text)?.[1]) || null : null;
  const wanted = text.replace(ANY_STATE, '').replace(isActive ? ROUNDS : '', '');
  if (!wanted && text) return offeredEntries(data, isActive);
  if (wanted.length < SHORTEST_NAME) return [];
  const isNamed = (names: string) => names.split(' ').some((_, index, words) => words.slice(index).join(' ').startsWith(wanted));
  const conditions = CONDITIONS.filter(({ labelKey }) => isNamed(normalized(inBothLanguages(labelKey))));
  const exhaustion = isNamed(normalized(inBothLanguages('exhaustion')));
  const effects = isActive ? [] : characterStates(data).filter(({ id, label }) => id.startsWith(effectState('')) && isNamed(normalized(label)))
    .map(({ id, label, remove }) => entry(id, t('paletteRemoveState', { name: label }), t('paletteRemoveState', { name: label }), remove));
  return [...effects, ...conditions.map((condition) => conditionEntry(data, condition, isActive, rounds)), ...(exhaustion ? [exhaustionEntry(data, isActive ? 1 : -1)] : [])];
}
