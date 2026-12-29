import { useState, type FormEvent } from 'react';
import {
  COINS_SHOWN, purseChanges, purseText, purseWorth,
} from '@/features/inventory/model';
import { t } from '@/shared/i18n';
import {
  exchangeCoins, exchangeRate, EXCHANGES, groupable, payFrom, readPurse, withPurse, type Coin, type Purse,
} from '@/shared/sheet/currency';
import { useSheet } from '@/shared/sheet/SheetContext';
import {
  Choice, Line, NumberLine, Section,
} from '../fields';

function CoinMark({ coin }: { coin: Coin }) {
  return <i className="coin" data-coin={coin} aria-hidden="true" />;
}

/** A price in one kind of coin: the change is made by the sheet, and shown before anything moves. */
function Payment() {
  const { data, apply } = useSheet();
  const [typed, setTyped] = useState('');
  const [coin, setCoin] = useState<Coin>('po');
  const purse = readPurse(data);
  const amount = Number.parseInt(typed, 10) || 0;
  const paid = payFrom(purse, coin, amount);
  const settle = (next: Purse | null) => {
    if (!next || !amount) return;
    apply((sheet) => withPurse(sheet, next));
    setTyped('');
  };
  const pay = (event: FormEvent) => {
    event.preventDefault();
    settle(paid);
  };
  let preview = t('paymentHint');
  if (amount) preview = paid ? purseChanges(purse, paid).map(({ text }) => text).join(' · ') : t('purseTooLight', { coins: purseText(purse) || t('emptyPurse') });
  return (
    <Section title={t('payOrReceive')}>
      <form className="payment" onSubmit={pay}>
        <input className="typed" value={typed} aria-label={t('coinAmount')} placeholder="0" inputMode="numeric" autoComplete="off" onChange={(event) => setTyped(event.target.value.replace(/\D/g, '').slice(0, 6))} />
        <Choice label={t('coins')} value={coin} options={COINS_SHOWN.map((value) => ({ value, label: t(value), mark: <CoinMark coin={value} /> }))} onPick={(value) => setCoin(COINS_SHOWN.find((known) => known === value) ?? 'po')} />
        <p className="aside" role="status" data-short={(amount > 0 && !paid) || undefined}>{preview}</p>
        <div className="two-ways">
          <button type="submit" disabled={!amount || !paid}>{t('pay')}</button>
          <button type="button" disabled={!amount} onClick={() => settle({ ...purse, [coin]: purse[coin] + amount })}>{t('receive')}</button>
        </div>
      </form>
    </Section>
  );
}

/** What each coin is worth, and the exchange both ways on the same line. */
function Exchanges() {
  const { data, apply } = useSheet();
  const purse = readPurse(data);
  const exchange = (from: Coin, count: number, to: Coin) => apply((sheet) => withPurse(sheet, exchangeCoins(readPurse(sheet), from, count, to) ?? readPurse(sheet)));
  return (
    <Section title={t('makeChange')}>
      <ul className="exchanges">
        {EXCHANGES.map(({ big, small }) => {
          const rate = exchangeRate(big, small);
          const count = groupable(purse, big, small);
          return (
            <li key={big}>
              <span>
                <CoinMark coin={big} />
                {t('coinRate', { big: t(big), rate, small: t(small) })}
              </span>
              <button type="button" disabled={!purse[big]} aria-label={t('breakCoinInto', { big: t(big), rate, small: t(small) })} onClick={() => exchange(big, 1, small)}>{t('breakCoin', { coin: t(big) })}</button>
              {/* Nobody wants more electrum. */}
              {big !== 'pe' && (
                <button type="button" disabled={!count} title={t('groupCoinsInto', { count: count || rate, small: t(small), big: t(big) })} aria-label={t('groupCoinsInto', { count: count || rate, small: t(small), big: t(big) })} onClick={() => exchange(small, count, big)}>{t('groupCoins')}</button>
              )}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

export default function CoinsPanel() {
  const { data } = useSheet();
  return (
    <>
      <Payment />
      <Section>
        {COINS_SHOWN.map((coin) => <NumberLine key={coin} label={t(coin)} field={coin} mark={<CoinMark coin={coin} />} />)}
        <Line label={t('purseTotal')}><b>{purseWorth(readPurse(data))}</b></Line>
      </Section>
      <Exchanges />
    </>
  );
}
