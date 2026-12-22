import { useId } from 'react';
import { t } from '@/shared/i18n';
import { useNextRoll } from '../context/NextRollContext';
import { ROLL_MODES } from '../model/diceTypes';

/** Chooses how the next d20 is rolled, before clicking it. */
export default function NextRollPicker() {
  const next = useNextRoll();
  const group = useId();
  if (!next) return null;
  return (
    <fieldset className="next-roll-picker" title={t('nextRollHint')}>
      <legend>{t('nextRoll')}</legend>
      {ROLL_MODES.map(({ value, labelKey }) => (
        <label key={value} data-mode={value}>
          <input
            type="radio"
            name={group}
            value={value}
            checked={next.mode === value}
            onChange={() => next.setMode(value)}
          />
          <span>{t(labelKey)}</span>
        </label>
      ))}
    </fieldset>
  );
}
