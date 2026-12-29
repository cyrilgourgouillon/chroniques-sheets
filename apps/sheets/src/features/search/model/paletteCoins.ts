import { coinAmount, purseChanges, purseText } from '@/features/inventory/model';
import { t } from '@/shared/i18n';
import {
  COIN_VALUES, COIN_TYPES, exchangeCoins, payFrom, readPurse, withPurse, type Coin, type Purse,
} from '@/shared/sheet/currency';
import type { SheetData } from '@/shared/sheet/types';
import {
  applied, change, refused, signed,
} from './paletteChange';
import type { PaletteEntry } from './paletteTypes';
import { normalized } from './search';

const COIN_NAMES: Record<Coin, string[]> = {
  pc: ['pc', 'cp', 'cuivre', 'copper'],
  pa: ['pa', 'sp', 'argent', 'silver'],
  pe: ['pe', 'ep', 'electrum'],
  po: ['po', 'gp', 'or', 'gold', 'piece', 'pieces', 'coin', 'coins'],
  pp: ['pp', 'platine', 'platinum'],
};

export const coinNamed = (name: string) => COIN_TYPES.find((type) => COIN_NAMES[type].includes(normalized(name).trim()));

/** The coins in the words of the sheet: only those that move, and the name of the coin when it is not obvious. */
function movement(before: Purse, after: Purse, coin: Coin) {
  const changes = purseChanges(before, after);
  return changes.length === 1 && changes[0].coin === coin ? change(before[coin], after[coin]) : changes.map(({ text }) => text).join(' · ');
}

/** Coins received, or paid: a bigger one is broken when it has to be. */
export function coinEntry(data: SheetData, coin: Coin, amount: number): PaletteEntry {
  const before = readPurse(data);
  const move = (purse: Purse) => (amount < 0 ? payFrom(purse, coin, -amount) : { ...purse, [coin]: purse[coin] + amount });
  const after = move(before);
  const entry = applied(`coin-${coin}`, 'pieces', 'coins', `${signed(amount)} ${t(coin)}`, after ? movement(before, after, coin) : '', (sheet) => {
    const next = move(readPurse(sheet));
    return next ? withPurse(sheet, next) : sheet;
  });
  return after ? entry : refused(entry, t('purseTooLight', { coins: purseText(before) || t('emptyPurse') }));
}

/** `15 pa`, `20 po en pp`: what coins are worth in others, and the exchange when the purse holds them. */
export function exchangeEntries(data: SheetData, amount: number, from: Coin, to: Coin | null): PaletteEntry[] {
  const purse = readPurse(data);
  // From the most precious. Nobody asks for electrum without naming it.
  const wanted = to ? [to] : [...COIN_TYPES].reverse().filter((coin) => coin !== from && coin !== 'pe');
  return wanted.flatMap((coin) => {
    if (coin === from) return [];
    const received = (amount * COIN_VALUES[from]) / COIN_VALUES[coin];
    const after = exchangeCoins(purse, from, amount, coin);
    const title = t('coinsAreWorth', {
      amount, from: t(from), received: coinAmount(received), to: t(coin),
    });
    const entry = applied(`exchange-${from}-${coin}`, 'pieces', 'coins', title, after ? movement(purse, after, from) : '', (sheet) => {
      const next = exchangeCoins(readPurse(sheet), from, amount, coin);
      return next ? withPurse(sheet, next) : sheet;
    });
    const named = { ...entry, actions: entry.actions.map((action) => ({ ...action, label: t('exchange') })) };
    if (after) return [named];
    return [refused(named, Number.isInteger(received) ? t('purseHolds', { count: purse[from], coin: t(from) }) : t('notWholeCoins'))];
  });
}
