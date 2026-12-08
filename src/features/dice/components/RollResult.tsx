import { t } from '@/shared/i18n';
import RollDice from './RollDice';
import { criticalOf } from '../model/dice';
import { CRITICAL_LABELS, ROLL_MODES } from '../model/diceTypes';

/** One line of the tray: what was rolled, which dice fell, and the total. */
export default function RollResult({ roll }) {
  const critical = criticalOf(roll);
  const mode = ROLL_MODES.find(({ value }) => value === roll.mode && value !== 'normal');
  return (
    <div className="roll" data-critique={critical || undefined}>
      <div className="roll-breakdown">
        <span className="roll-label">{roll.label}</span>
        <RollDice roll={roll} />
        {(mode || critical) && (
          <span className="roll-note">
            {mode && t(mode.labelKey)}
            {mode && critical && ' · '}
            {critical && t(CRITICAL_LABELS[critical])}
          </span>
        )}
      </div>
      <span className="roll-total" data-wide={String(roll.total).length > 5 || undefined}>{roll.total}</span>
    </div>
  );
}
