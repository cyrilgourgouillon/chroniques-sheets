import { fieldText } from '@/shared/sheet/fieldText';
import { useState } from 'react';
import {
  afterHitDie, HIT_DIE_FIELD, HIT_DIE_SIZES, hitDieExpression, hitDieSides, maxHitDice, remainingHitDice,
} from '@/features/character/model';
import { DieIcon, useDice } from '@/features/dice';
import { useSheet } from '@/shared/sheet/SheetContext';
import { t } from '@/shared/i18n';

/** Hit dice spent during a short rest. Each one heals as soon as it lands. */
export default function HitDiceSpend() {
  const { data, update, apply } = useSheet();
  const { rollExpression, rolling } = useDice();
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const remaining = remainingHitDice(data);
  const expression = hitDieExpression(data);

  return (
    <section className="rest-hit-dice" aria-labelledby="rest-hit-dice-title">
      <h3 id="rest-hit-dice-title">{t('hitDice')}</h3>
      <p>
        {t('hitDiceLeft', {
          remaining, max: maxHitDice(data), current: fieldText(data.points_vie_actuel) || '—', maximum: fieldText(data.points_vie_max) || '—',
        })}
      </p>
      <div className="rest-hit-dice-controls">
        <label>
          <span>{t('hitDieSize')}</span>
          <select className="ef" value={hitDieSides(data)} onChange={(event) => update(HIT_DIE_FIELD, event.target.value)}>
            {HIT_DIE_SIZES.map((sides) => <option key={sides} value={sides}>{`d${sides}`}</option>)}
          </select>
        </label>
        <button
          type="button"
          className="sheet-button"
          disabled={remaining === 0 || rolling}
          onClick={() => rollExpression(expression, {
            name: t('hitDie'),
            onReveal: ({ total }) => {
              setLastRoll(Math.max(1, total));
              apply((current) => afterHitDie(current, total));
            },
          })}
        >
          <DieIcon />
          {t('rollHitDie', { expression })}
        </button>
      </div>
      <p role="status">{lastRoll === null ? '' : t('hitDieHealed', { amount: lastRoll })}</p>
    </section>
  );
}
