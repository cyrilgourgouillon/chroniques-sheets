import { getLanguage, t } from '@/shared/i18n';
import {
  COIN_TYPES, COIN_VALUES, purseValue, type Coin, type Purse,
} from '@/shared/sheet/currency';

/** From the most precious to the least, as they are read. */
export const COINS_SHOWN: readonly Coin[] = [...COIN_TYPES].reverse();

export const coinAmount = (amount: number) => amount.toLocaleString(getLanguage(), { maximumFractionDigits: 4 });

/** `2 PP, 3 PO`. Empty for an empty purse. */
export const purseText = (purse: Purse) => COINS_SHOWN.filter((coin) => purse[coin]).map((coin) => `${purse[coin]} ${t(coin)}`).join(', ');

/** Everything it holds, counted in gold. */
export const purseWorth = (purse: Purse) => `${coinAmount(purseValue(purse) / COIN_VALUES.po)} ${t('po')}`;

/** The coins that move, one by one: `PO 3 → 8`. */
export const purseChanges = (before: Purse, after: Purse) => COINS_SHOWN.filter((coin) => before[coin] !== after[coin])
  .map((coin) => ({ coin, text: `${t(coin)} ${before[coin]} → ${after[coin]}` }));
