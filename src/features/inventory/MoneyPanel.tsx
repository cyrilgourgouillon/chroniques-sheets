import { useState } from 'react';
import Panel from '@/shared/ui/common/SheetPanel';
import TextField from '@/shared/ui/fields/TextField';
import { useSheet } from '@/shared/sheet/SheetContext';

import { t } from '@/shared/i18n';

const COIN_TYPES = ['pc', 'pa', 'pe', 'po', 'pp'];

export default function MoneyPanel() {
  const { apply } = useSheet();
  const [amount, setAmount] = useState('1');
  const [coin, setCoin] = useState('po');

  const adjust = (direction) => {
    const quantity = Number.parseInt(amount, 10);
    if (!Number.isSafeInteger(quantity) || quantity < 1) return;

    apply((data) => {
      const stored = Number.parseInt(data[coin], 10);
      const current = Number.isSafeInteger(stored) && stored >= 0 ? stored : 0;
      const next = direction === 'add' ? current + quantity : Math.max(0, current - quantity);
      if (!Number.isSafeInteger(next)) return data;
      return { ...data, [coin]: String(next) };
    }, `money:${coin}:${direction}`);
  };

  return (
    <Panel as="div" id="pieces" title={t('Pièces')}>
      <div className="money-grid">
        {COIN_TYPES.map((coinType) => (
          <div className="coin-block" key={coinType}>
            <div className="coin-label">{coinType.toUpperCase()}</div>
            <TextField name={coinType} />
          </div>
        ))}
      </div>
      <div className="money-quick-adjust" role="group" aria-label={t('Ajustement rapide des pièces')}>
        <div className="money-adjust-field">
          <label htmlFor="money-adjust-amount">{t('Quantité')}</label>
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
          <label htmlFor="money-adjust-coin">{t('Pièce')}</label>
          <select id="money-adjust-coin" value={coin} onChange={(event) => setCoin(event.target.value)}>
            {COIN_TYPES.map((type) => <option value={type} key={type}>{type.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="money-adjust-actions">
          <button type="button" className="sheet-button money-adjust-remove" onClick={() => adjust('remove')}>
            <span aria-hidden="true">{t('−')}</span>
            {' '}
            {t('Retirer')}
          </button>
          <button type="button" className="sheet-button money-adjust-add" onClick={() => adjust('add')}>
            <span aria-hidden="true">{t('+')}</span>
            {' '}
            {t('Ajouter')}
          </button>
        </div>
      </div>
    </Panel>
  );
}
