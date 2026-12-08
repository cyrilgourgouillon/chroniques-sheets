import { formatModifier } from '@/shared/utils/formatModifier';
import { isDieDropped } from '../model/dice';
import { DICE_TYPES } from '../model/diceTypes';

/**
 * The dice that fell, with the one advantage discarded struck through, then the bonus.
 * With two equal dice one of them is still the discarded one.
 */
export default function RollDice({ roll }) {
  return (
    <span className="roll-detail">
      {roll.dice.map((die, index) => {
        const sides = roll.dieSides?.[index] ?? roll.sides;
        const shape = DICE_TYPES.find((type) => type.sides === sides)?.shape ?? 'd100';
        const dropped = isDieDropped(roll, index);
        return (
          <span key={index} className={`roll-die die-${shape}${dropped ? ' dropped' : ''}`} title={`d${sides}`}>
            {die}
          </span>
        );
      })}
      {roll.modifier !== 0 && <span className="roll-modifier">{formatModifier(roll.modifier)}</span>}
    </span>
  );
}
