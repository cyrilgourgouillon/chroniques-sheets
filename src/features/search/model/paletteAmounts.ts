import { hasInspiration, withInspiration } from '@/features/character/model';
import { inBothLanguages, t, type TranslationKey } from '@/shared/i18n';
import { COIN_TYPES } from '@/shared/sheet/currency';
import { fieldInteger } from '@/shared/sheet/fieldText';
import {
  changeHitPoints, concentrationSpell, inventoryQuantity, pendingConcentrationSave, readHitPoints, setHitPoints, withStockChanged, type HitPointChange,
} from '@/shared/sheet/model';
import { filledRows, ROW_LISTS, type RowList } from '@/shared/sheet/rowLists';
import type { SheetData } from '@/shared/sheet/types';
import { readDamageWords } from './damageWords';
import { featureUseEntries, namesSlots, slotEntries } from './paletteReserves';
import { namedStateEntries, namesStateList } from './paletteStates';
import type { PaletteEntry } from './paletteTypes';
import { fuzzyScore, normalized } from './search';

type Coin = (typeof COIN_TYPES)[number];

const HIT_POINT_NAMES = new Set(['pv', 'hp', 'point de vie', 'points de vie', 'hit points']);
const TEMPORARY_NAMES = new Set(['temp', 'temporaire', 'temporaires', 'temporary', 'pv temp', 'pv temporaires', 'temp hp', 'pvt']);
const EXPERIENCE_NAMES = new Set(['px', 'xp', 'exp', 'experience']);
const COIN_NAMES: Record<Coin, string[]> = {
  pc: ['pc', 'cp', 'cuivre', 'copper'],
  pa: ['pa', 'sp', 'argent', 'silver'],
  pe: ['pe', 'ep', 'electrum'],
  po: ['po', 'gp', 'or', 'gold', 'piece', 'pieces', 'coin', 'coins'],
  pp: ['pp', 'platine', 'platinum'],
};

const signed = (amount: number) => (amount < 0 ? `−${-amount}` : `+${amount}`);
const counted = (value: unknown) => Math.max(0, fieldInteger(value) || 0);
const change = (before: number, after: number) => `${before} → ${after}`;

const applied = (key: string, icon: PaletteEntry['icon'], kindKey: TranslationKey, title: string, detail: string, effect: (data: SheetData) => SheetData): PaletteEntry => ({
  key,
  icon,
  kind: t(kindKey),
  title,
  detail,
  rank: 0,
  actions: [{ id: 'apply', label: t('paletteApply'), effect: { type: 'change', change: effect, message: `${title} : ${detail}` } }],
});

/** Shown with its reason, but nothing runs. */
const refused = (entry: PaletteEntry, reason: string): PaletteEntry => ({ ...entry, detail: reason, actions: entry.actions.map((action) => ({ ...action, disabled: true })) });

/** Hit points put right: `pv 35`. */
export function exactHitPointEntry(data: SheetData, points: number): PaletteEntry {
  const { current } = readHitPoints(data);
  return applied('hp-exact', 'heart', 'hitPointsLabel', t('paletteSetHitPoints', { points }), change(current, points), (sheet) => setHitPoints(sheet, points));
}

function hitPointEntry(data: SheetData, kind: HitPointChange, amount: number, precision = ''): PaletteEntry {
  const before = readHitPoints(data);
  const after = readHitPoints(changeHitPoints(data, kind, amount));
  const titles: Record<HitPointChange, TranslationKey> = { damage: 'paletteLoseHitPoints', heal: 'paletteHeal', temp: 'paletteTemporary' };
  const current = change(before.current, after.current);
  const hurt = changeHitPoints(data, kind, amount);
  const difficulty = kind === 'damage' ? pendingConcentrationSave(hurt) : null;
  const isLost = concentrationSpell(data) !== concentrationSpell(hurt);
  let concentration = '';
  if (difficulty) concentration = t('concentrationSave', { difficulty });
  if (isLost) concentration = t('paletteConcentrationStopped', { spell: concentrationSpell(data) });
  const temporary = before.temporary !== after.temporary ? t('paletteTemporaryChange', { change: change(before.temporary, after.temporary) }) : '';
  const detail = kind === 'temp' ? change(before.temporary, after.temporary) : [current, temporary, concentration].filter(Boolean).join(' · ');
  return applied(`hp-${kind}`, 'heart', 'hitPointsLabel', [t(titles[kind], { amount }), precision && `(${precision})`].filter(Boolean).join(' '), detail, (sheet) => changeHitPoints(sheet, kind, amount));
}

function coinEntry(data: SheetData, coin: Coin, amount: number): PaletteEntry {
  const before = counted(data[coin]);
  const entry = applied(`coin-${coin}`, 'pieces', 'coins', `${signed(amount)} ${t(coin)}`, change(before, before + amount), (sheet) => ({ ...sheet, [coin]: String(Math.max(0, counted(sheet[coin]) + amount)) }));
  return before + amount < 0 ? refused(entry, t('paletteOnly', { count: before })) : entry;
}

function stockEntry(data: SheetData, row: number, name: string, amount: number): PaletteEntry {
  const before = inventoryQuantity(data, row);
  const entry = applied(`stock-${row}`, 'equipement', 'paletteItem', `${signed(amount)} × ${name}`, change(before, before + amount), (sheet) => withStockChanged(sheet, row, amount));
  return before + amount < 0 ? refused(entry, t('paletteOnly', { count: before })) : entry;
}

/** Gives the inspiration or takes it away. There is only one to have. */
export function inspirationEntry(data: SheetData, gained: boolean): PaletteEntry {
  const titleKey = gained ? 'paletteGainInspiration' : 'paletteSpendInspiration';
  const entry: PaletteEntry = {
    key: 'command-inspiration',
    icon: 'star',
    kind: t('paletteCommand'),
    title: t(titleKey),
    words: `${inBothLanguages(titleKey)} ${inBothLanguages('inspiration')}`,
    rank: 0,
    actions: [{
      id: 'apply',
      label: t('paletteApply'),
      effect: {
        type: 'change', change: (sheet) => withInspiration(sheet, gained), message: t(gained ? 'paletteInspirationGained' : 'paletteInspirationSpent'),
      },
    }],
  };
  if (hasInspiration(data) !== gained) return entry;
  return refused(entry, t(gained ? 'paletteAlreadyInspired' : 'paletteNotInspired'));
}

/** `+inspiration`, `-l’inspiration`, or its first letters. */
function namesInspiration(name: string) {
  const wanted = normalized(name).trim().replace(/^(?:l['’]\s*|the )/, '');
  if (wanted === 'inspiration') return 'exactly';
  return wanted.length >= 3 && 'inspiration'.startsWith(wanted) ? 'maybe' : false;
}

/** The inspiration and the conditions come before what the same words could also mean. */
function withStatesFirst(data: SheetData, name: string, gained: boolean, others: () => PaletteEntry[]): PaletteEntry[] {
  const named = namesInspiration(name);
  // A bard also spends their own.
  if (named === 'exactly') return [inspirationEntry(data, gained), ...featureUseEntries(data, name, gained ? 1 : -1)];
  const states = namedStateEntries(data, name, gained);
  // Asked for by the word itself, the list stands alone.
  if (namesStateList(name)) return states;
  return [...(named ? [inspirationEntry(data, gained)] : []), ...states, ...others()];
}

const matchingItems = (data: SheetData, name: string) => filledRows(data, 'inventaire')
  .map((item) => ({ ...item, score: fuzzyScore(name, item.title) }))
  .filter(({ score }) => Number.isFinite(score))
  .sort((left, right) => left.score - right.score);

const newRowEntry = ({ key, section, addKey }: RowList, title: string, quantity?: number): PaletteEntry => ({
  key: `add-${key}`,
  icon: section,
  kind: t('paletteNewRow'),
  title: title ? t('paletteAddNamed', { action: t(addKey), name: title }) : t(addKey),
  detail: quantity ? `× ${quantity}` : undefined,
  words: inBothLanguages(addKey),
  rank: 10,
  actions: [{
    id: 'add',
    label: t('add'),
    effect: {
      type: 'add', list: key, title, quantity,
    },
  }],
});

/** Things of the bag, counted up or down, and a new one when none has that name. */
function itemAmountEntries(data: SheetData, sign: 1 | -1, amount: number, name: string): PaletteEntry[] {
  const wanted = normalized(name).trim();
  const items = matchingItems(data, name).slice(0, 5).map(({ row, title }) => stockEntry(data, row, title, sign * amount));
  const known = filledRows(data, 'inventaire').some(({ title }) => normalized(title) === wanted);
  return sign > 0 && !known ? [...items, newRowEntry(ROW_LISTS.inventaire, name, amount)] : items;
}

/** `-12 feu`, `-12/2`: damage, with its type or its share. */
function damageEntry(data: SheetData, amount: number, name: string): PaletteEntry | null {
  const words = readDamageWords(name);
  if (!words) return null;
  const { type, factor } = words;
  const factorText = { 0.5: t('paletteHalfOf', { amount }), 1: '', 2: t('paletteTwice', { amount }) }[factor];
  return hitPointEntry(data, 'damage', Math.floor(amount * factor), [type, factorText].filter(Boolean).join(', '));
}

/** `-12`, `+10 po`, `-1 potion`: a sign and a number always change something already counted on the sheet. */
export function amountEntries(data: SheetData, sign: 1 | -1, amount: number, name: string): PaletteEntry[] {
  if (!amount) return [];
  const wanted = normalized(name).trim();
  if (TEMPORARY_NAMES.has(wanted)) return sign > 0 ? [hitPointEntry(data, 'temp', amount)] : [];
  if (EXPERIENCE_NAMES.has(wanted)) {
    const before = counted(data.px);
    const after = Math.max(0, before + sign * amount);
    return [applied('experience', 'header', 'paletteExperience', `${signed(sign * amount)} ${t('experienceShort')}`, change(before, after), (sheet) => ({ ...sheet, px: String(Math.max(0, counted(sheet.px) + sign * amount)) }))];
  }
  if (!wanted || HIT_POINT_NAMES.has(wanted)) {
    const entries = sign < 0 ? [hitPointEntry(data, 'damage', amount)] : [hitPointEntry(data, 'heal', amount), hitPointEntry(data, 'temp', amount)];
    return wanted ? entries.slice(0, 1) : [...entries, coinEntry(data, 'po', sign * amount)];
  }
  const coin = COIN_TYPES.find((type) => COIN_NAMES[type].includes(wanted));
  if (coin) return [coinEntry(data, coin, sign * amount)];
  if (namesSlots(name)) return slotEntries(data, name, sign * amount);
  // The very name of a thing in the bag means that thing, whatever else it could say.
  if (filledRows(data, 'inventaire').some(({ title }) => normalized(title).trim() === wanted)) return itemAmountEntries(data, sign, amount, name);
  const damage = sign < 0 ? damageEntry(data, amount, name) : null;
  const others = withStatesFirst(data, name, sign > 0, () => [...featureUseEntries(data, name, sign * amount), ...itemAmountEntries(data, sign, amount, name)]);
  if (!damage) return others;
  // One flask is thrown more often than one point of damage is taken.
  return amount === 1 ? [...others, damage] : [damage, ...others];
}

/** `sort boule de feu` → the list named first, and what follows. The longest name wins. */
function readTarget(name: string) {
  const text = normalized(name);
  return Object.values(ROW_LISTS).flatMap((target) => target.names.map((keyword) => ({ target, keyword })))
    .sort((left, right) => right.keyword.length - left.keyword.length)
    .filter(({ keyword }) => text === keyword || text.startsWith(`${keyword} `))
    .map(({ target, keyword }) => ({ target, title: name.slice(keyword.length).trim() }))[0];
}

/** `potion 3` → three potions. */
function readQuantity(name: string) {
  const match = /^(.*\S)\s+(\d+)$/.exec(name);
  return match && Number(match[2]) > 0 ? { title: match[1], quantity: Number(match[2]) } : { title: name, quantity: 1 };
}

/** A row of the list that is named, or of any list. */
function newEntries(data: SheetData, name: string): PaletteEntry[] {
  const named = readTarget(name);
  const wanted = named?.title ?? name;
  const { title, quantity } = readQuantity(wanted);
  const carried = !named || named.target === ROW_LISTS.inventaire
    ? matchingItems(data, title).filter(() => title).slice(0, 3).map((item) => stockEntry(data, item.row, item.title, quantity)) : [];
  if (named) {
    return named.target === ROW_LISTS.inventaire
      ? [...carried, newRowEntry(named.target, title, title ? quantity : undefined)]
      : [newRowEntry(named.target, wanted)];
  }
  const targets = Object.values(ROW_LISTS).sort((left, right) => Number(right.key === 'inventaire') - Number(left.key === 'inventaire'));
  return [...carried, ...targets.map((target) => (target.key === 'inventaire' ? newRowEntry(target, title, title ? quantity : undefined) : newRowEntry(target, name)))];
}

/** `+ sort boule de feu`, or `+ potion 3` when the kind is left for the player to choose. */
export function additionEntries(data: SheetData, name: string): PaletteEntry[] {
  if (namesSlots(name)) return slotEntries(data, name, 1);
  return withStatesFirst(data, name, true, () => [...featureUseEntries(data, name, 1), ...newEntries(data, name)]);
}
