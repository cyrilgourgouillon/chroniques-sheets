import { t } from '@/shared/i18n';
import DieIcon from './DieIcon';
import { ROLL_MODES } from '../model/diceTypes';
import { useDice } from '../context/DiceContext';

const modeName = (mode) => t((ROLL_MODES.find((entry) => entry.value === mode) ?? ROLL_MODES[0]).labelKey).toLowerCase();

/**
 * The visible "roll this" affordance next to a computed bonus. The bonus itself
 * stays plain text — this button is what you click. Its colour tells you which
 * mode the d20 will be thrown in.
 */
export default function RollButton({ label, bonus }) {
  const { roll, mode } = useDice();
  const title = t('rollWithMode', { label, mode: modeName(mode) });

  return (
    <button
      type="button"
      className="roll-button"
      data-mode={mode}
      title={title}
      aria-label={title}
      onClick={() => roll(label, bonus)}
    >
      <DieIcon />
    </button>
  );
}
