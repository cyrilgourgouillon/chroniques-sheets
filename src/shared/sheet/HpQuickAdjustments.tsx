import { useState } from 'react';
import { changeHitPoints, type HitPointChange } from '@/shared/sheet/model';
import { useSheet } from '@/shared/sheet/SheetContext';

import { t } from '@/shared/i18n';

export default function HpQuickAdjustments() {
  const { apply } = useSheet();
  const [amount, setAmount] = useState('1');
  const adjust = (change: HitPointChange) => {
    const points = Number.parseInt(amount, 10) || 0;
    apply((data) => changeHitPoints(data, change, points), `hit-points:${change}`);
  };

  return (
    <div className="hp-quick-adjust" role="group" aria-label={t('quickHitPointAdjustment')}>
      <div className="hp-adjust-amount">
        <label htmlFor="hp-adjust-amount">{t('quantity')}</label>
        <input id="hp-adjust-amount" className="ef" type="number" min="1" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} />
      </div>
      <div className="hp-adjust-actions">
        <button type="button" className="sheet-button hp-adjust-damage" aria-label={t('applyDamage')} title={t('applyDamage')} onClick={() => adjust('damage')}>
          <span aria-hidden="true">−</span>
        </button>
        <button type="button" className="sheet-button hp-adjust-heal" aria-label={t('healHitPoints')} title={t('healHitPoints')} onClick={() => adjust('heal')}>
          <span aria-hidden="true">+</span>
        </button>
        <button type="button" className="sheet-button hp-adjust-temp" aria-label={t('setTemporaryHitPoints')} title={t('setTemporaryHitPoints')} onClick={() => adjust('temp')}>
          <span aria-hidden="true">{t('temporaryHitPointsShort')}</span>
        </button>
      </div>
    </div>
  );
}
