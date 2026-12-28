import { fieldInteger } from './fieldText';
import type { SheetData } from './types';

/** From the least precious to the most. */
export const COIN_TYPES = ['pc', 'pa', 'pe', 'po', 'pp'] as const;
export type Coin = (typeof COIN_TYPES)[number];
export type Purse = Readonly<Record<Coin, number>>;

/** What each is worth, in copper. Every value divides the next ones. */
export const COIN_VALUES: Purse = {
  pc: 1, pa: 10, pe: 50, po: 100, pp: 1000,
};

/** Nobody gives change in electrum. */
const CHANGE_COINS: readonly Coin[] = ['po', 'pa', 'pc'];

/** Each coin next to the one it is broken into. */
export const EXCHANGES: readonly { big: Coin; small: Coin }[] = [
  { big: 'pp', small: 'po' },
  { big: 'po', small: 'pa' },
  { big: 'pe', small: 'pa' },
  { big: 'pa', small: 'pc' },
];

export const exchangeRate = (big: Coin, small: Coin) => COIN_VALUES[big] / COIN_VALUES[small];

export function readPurse(data: SheetData): Purse {
  const count = (coin: Coin) => Math.max(0, fieldInteger(data[coin]) || 0);
  return {
    pc: count('pc'), pa: count('pa'), pe: count('pe'), po: count('po'), pp: count('pp'),
  };
}

/** Only the coins that changed are written. */
export function withPurse(data: SheetData, purse: Purse): SheetData {
  const before = readPurse(data);
  const changed = COIN_TYPES.filter((coin) => before[coin] !== purse[coin]);
  return changed.length ? { ...data, ...Object.fromEntries(changed.map((coin) => [coin, String(purse[coin])])) } : data;
}

/** The whole purse, in copper. */
export const purseValue = (purse: Purse) => COIN_TYPES.reduce((sum, coin) => sum + purse[coin] * COIN_VALUES[coin], 0);

/**
 * Pays an amount, and takes the change back. The coins asked for go first, then the nearest bigger one
 * is broken. Smaller coins only serve once there is nothing left to break. Null when the purse is too light.
 */
export function payFrom(purse: Purse, coin: Coin, amount: number): Purse | null {
  let owed = amount * COIN_VALUES[coin];
  if (purseValue(purse) < owed) return null;
  const left = { ...purse };
  const give = (type: Coin, wanted: number) => {
    const count = Math.max(0, Math.min(left[type], wanted));
    left[type] -= count;
    owed -= count * COIN_VALUES[type];
  };
  const rank = COIN_TYPES.indexOf(coin);
  COIN_TYPES.slice(rank).forEach((type) => give(type, Math.ceil(owed / COIN_VALUES[type])));
  COIN_TYPES.slice(0, rank).reverse().forEach((type) => give(type, Math.floor(owed / COIN_VALUES[type])));
  CHANGE_COINS.forEach((type) => {
    const back = Math.max(0, Math.floor(-owed / COIN_VALUES[type]));
    left[type] += back;
    owed += back * COIN_VALUES[type];
  });
  return left;
}

/** Changes some coins for others of the same worth. Null when they are missing, or do not make whole coins. */
export function exchangeCoins(purse: Purse, from: Coin, count: number, to: Coin): Purse | null {
  const received = (count * COIN_VALUES[from]) / COIN_VALUES[to];
  if (from === to || count <= 0 || purse[from] < count || !Number.isInteger(received)) return null;
  return { ...purse, [from]: purse[from] - count, [to]: purse[to] + received };
}

/** The most small coins that make whole big ones. */
export const groupable = (purse: Purse, big: Coin, small: Coin) => purse[small] - (purse[small] % exchangeRate(big, small));
