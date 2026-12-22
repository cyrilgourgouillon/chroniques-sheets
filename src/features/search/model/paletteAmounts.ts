import { inBothLanguages, t, type TranslationKey } from '@/shared/i18n';
import { COIN_TYPES } from '@/shared/sheet/currency';
import { fieldInteger } from '@/shared/sheet/fieldText';
import {
  changeHitPoints, inventoryQuantity, readHitPoints, withStockChanged, type HitPointChange,
} from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import { ADD_TARGETS, LIST_TARGETS, type ListTarget } from './listTargets';
import type { PaletteEntry } from './paletteTypes';
import { fuzzyScore, normalized } from './search';
import { inventoryItems } from './inventoryItems';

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

function hitPointEntry(data: SheetData, kind: HitPointChange, amount: number): PaletteEntry {
  const before = readHitPoints(data);
  const after = readHitPoints(changeHitPoints(data, kind, amount));
  const titles: Record<HitPointChange, TranslationKey> = { damage: 'paletteLoseHitPoints', heal: 'paletteHeal', temp: 'paletteTemporary' };
  const current = change(before.current, after.current);
  const temporary = before.temporary !== after.temporary ? t('paletteTemporaryChange', { change: change(before.temporary, after.temporary) }) : '';
  const detail = kind === 'temp' ? change(before.temporary, after.temporary) : [current, temporary].filter(Boolean).join(' · ');
  return applied(`hp-${kind}`, 'heart', 'hitPointsLabel', t(titles[kind], { amount }), detail, (sheet) => changeHitPoints(sheet, kind, amount));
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

const matchingItems = (data: SheetData, name: string) => inventoryItems(data)
  .map((item) => ({ ...item, score: fuzzyScore(name, item.itemName) }))
  .filter(({ score }) => Number.isFinite(score))
  .sort((left, right) => left.score - right.score);

const newRowEntry = ({ key, section, titleKey }: ListTarget, title: string, quantity?: number): PaletteEntry => ({
  key: `add-${key}`,
  icon: section,
  kind: t('paletteNewRow'),
  title: title ? t('paletteAddNamed', { action: t(titleKey), name: title }) : t(titleKey),
  detail: quantity ? `× ${quantity}` : undefined,
  words: inBothLanguages(titleKey),
  rank: 10,
  actions: [{
    id: 'add',
    label: t('add'),
    effect: {
      type: 'add', listKey: key, title, quantity,
    },
  }],
});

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
  const items = matchingItems(data, name).slice(0, 5).map(({ row, itemName }) => stockEntry(data, row, itemName, sign * amount));
  const known = inventoryItems(data).some(({ itemName }) => normalized(itemName) === wanted);
  return sign > 0 && !known ? [...items, newRowEntry(LIST_TARGETS.inventaire, name, amount)] : items;
}

/** `sort boule de feu` → the list named first, and what follows. The longest name wins. */
function readTarget(name: string) {
  const text = normalized(name);
  return ADD_TARGETS.flatMap((target) => target.names.map((keyword) => ({ target, keyword })))
    .sort((left, right) => right.keyword.length - left.keyword.length)
    .filter(({ keyword }) => text === keyword || text.startsWith(`${keyword} `))
    .map(({ target, keyword }) => ({ target, title: name.slice(keyword.length).trim() }))[0];
}

/** `potion 3` → three potions. */
function readQuantity(name: string) {
  const match = /^(.*\S)\s+(\d+)$/.exec(name);
  return match && Number(match[2]) > 0 ? { title: match[1], quantity: Number(match[2]) } : { title: name, quantity: 1 };
}

/** `+ sort boule de feu`, or `+ potion 3` when the kind is left for the player to choose. */
export function additionEntries(data: SheetData, name: string): PaletteEntry[] {
  const named = readTarget(name);
  const wanted = named?.title ?? name;
  const { title, quantity } = readQuantity(wanted);
  const carried = !named || named.target === LIST_TARGETS.inventaire
    ? matchingItems(data, title).filter(() => title).slice(0, 3).map(({ row, itemName }) => stockEntry(data, row, itemName, quantity)) : [];
  if (named) {
    return named.target === LIST_TARGETS.inventaire
      ? [...carried, newRowEntry(named.target, title, title ? quantity : undefined)]
      : [newRowEntry(named.target, wanted)];
  }
  const targets = [...ADD_TARGETS].sort((left, right) => Number(right.key === 'inventaire') - Number(left.key === 'inventaire'));
  return [...carried, ...targets.map((target) => (target.key === 'inventaire' ? newRowEntry(target, title, title ? quantity : undefined) : newRowEntry(target, name)))];
}
