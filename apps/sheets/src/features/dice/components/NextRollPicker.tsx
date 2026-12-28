import { useId } from 'react';
import { t } from '@/shared/i18n';
import type { RollMode } from '@chroniques/dice-core';
import { useNextRoll } from '../context/NextRollContext';

/** From the worst to the best, as on a scale. */
const MODES = [
  { value: 'desavantage', labelKey: 'disadvantage' },
  { value: 'normal', labelKey: 'normalRoll' },
  { value: 'avantage', labelKey: 'advantage' },
] as const satisfies readonly { value: RollMode; labelKey: string }[];

/** Chooses how the next d20 is rolled, before clicking it. */
export default function NextRollPicker() {
  const next = useNextRoll();
  const group = useId();
  return (
    <div className="modes" role="radiogroup" aria-label={t('nextRoll')} title={t('nextRollHint')}>
      {MODES.map(({ value, labelKey }) => (
        <label key={value} data-mode={value}>
          <input type="radio" name={group} value={value} checked={next.mode === value} onChange={() => next.setMode(value)} />
          <span>{t(labelKey)}</span>
        </label>
      ))}
    </div>
  );
}
