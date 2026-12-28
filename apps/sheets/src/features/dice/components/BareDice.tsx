import { t } from '@/shared/i18n';
import { DieShape, dieShapeOf } from '@chroniques/dice-react';
import { useDice } from '../context/DiceContext';
import { useNextRoll } from '../context/NextRollContext';

const DICE = [4, 6, 8, 10, 12, 20, 100];

/** The seven dice of a set, each a click away. The d20 takes the mode chosen for it. */
export default function BareDice() {
  const { rollExpression } = useDice();
  const { mode, setMode } = useNextRoll();
  const roll = (sides: number) => {
    if (sides !== 20) {
      rollExpression(`1d${sides}`);
      return;
    }
    rollExpression('1d20', { mode });
    setMode('normal');
  };
  return (
    <div className="bare-dice" role="group" aria-label={t('diceQuickRoll')}>
      {DICE.map((sides) => (
        <button key={sides} type="button" data-sides={dieShapeOf(sides)} aria-label={t('rollDie', { sides })} title={t('rollDie', { sides })} onClick={() => roll(sides)}>
          <DieShape sides={sides} />
          <b>{sides === 100 ? '%' : sides}</b>
        </button>
      ))}
    </div>
  );
}
