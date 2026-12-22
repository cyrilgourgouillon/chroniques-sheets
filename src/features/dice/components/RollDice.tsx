import { formatModifier } from '@/shared/utils/formatModifier';
import type { RolledDice } from '../model/dice';
import { DICE_TYPES } from '../model/diceTypes';

/** The dice that fell, with the discarded ones struck through, then the bonus. */
export default function RollDice({ dice, modifier }: Pick<RolledDice, 'dice' | 'modifier'>) {
  return (
    <span className="roll-detail">
      {dice.map(({ sides, value, dropped }, index) => {
        const shape = DICE_TYPES.find((type) => type.sides === sides)?.shape ?? 'd100';
        return (
          <span key={index} className={`roll-die die-${shape}${dropped ? ' dropped' : ''}`} title={`d${sides}`}>
            {value}
          </span>
        );
      })}
      {modifier !== 0 && <span className="roll-modifier">{formatModifier(modifier)}</span>}
    </span>
  );
}
