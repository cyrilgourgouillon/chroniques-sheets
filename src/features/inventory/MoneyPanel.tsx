import { fieldInteger } from '@/shared/sheet/fieldText';
import { useState } from 'react';
import Panel from '@/shared/ui/common/SheetPanel';
import TextField from '@/shared/ui/fields/TextField';
import { useSheet } from '@/shared/sheet/SheetContext';
import { COIN_TYPES } from '@/shared/sheet/currency';

import { t } from '@/shared/i18n';

export default function MoneyPanel() {
  const { apply } = useSheet();
  const [amount, setAmount] = useState('1');
  const [coin, setCoin] = useState('po');

  const adjust = (direction: 'add' | 'remove') => {
    const quantity = Number.parseInt(amount, 10);
    if (!Number.isSafeInteger(quantity) || quantity < 1) return;

    apply((data) => {
      const stored = fieldInteger(data[coin]);
      const current = Number.isSafeInteger(stored) && stored >= 0 ? stored : 0;
      const next = direction === 'add' ? current + quantity : Math.max(0, current - quantity);
      if (!Number.isSafeInteger(next)) return data;
      return { ...data, [coin]: String(next) };
    }, `money:${coin}:${direction}`);
  };

  return (
    <Panel as="div" id="pieces" title={t('coins')}>
      <div className="money-grid">
        {COIN_TYPES.map((coinType) => (
          <div className="coin-block" key={coinType}>
            <div className="coin-label">{t(coinType)}</div>
            <TextField name={coinType} />
          </div>
        ))}
      </div>
      <div className="money-quick-adjust" role="group" aria-label={t('quickCoinAdjustment')}>
        <div className="money-adjust-field">
          <label htmlFor="money-adjust-amount">{t('quantity')}</label>
          <input
            id="money-adjust-amount"
            className="ef"
            type="number"
            min="1"
            step="1"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </div>
        <div className="money-adjust-field">
          <label htmlFor="money-adjust-coin">{t('coin')}</label>
          <select id="money-adjust-coin" value={coin} onChange={(event) => setCoin(event.target.value)}>
            {COIN_TYPES.map((type) => <option value={type} key={type}>{t(type)}</option>)}
          </select>
        </div>
        <div className="money-adjust-actions">
          <button type="button" className="sheet-button money-adjust-remove" onClick={() => adjust('remove')}>
            <span aria-hidden="true">−</span>
            {' '}
            {t('remove')}
          </button>
          <button type="button" className="sheet-button money-adjust-add" onClick={() => adjust('add')}>
            <span aria-hidden="true">+</span>
            {' '}
            {t('add')}
          </button>
        </div>
      </div>
    </Panel>
  );
}
