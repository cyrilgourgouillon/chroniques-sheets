import type { ReactNode } from 'react';
import { t } from '@/shared/i18n';
import { formatModifier } from '@/shared/utils/formatModifier';
import { allowsAdvantage, parseDiceExpression, type DiceExpression } from '@chroniques/dice-core';
import { DieShape, dieShapeOf } from '@chroniques/dice-react';
import { useDice } from '../context/DiceContext';
import { ROLL_MODES } from '../model/diceTypes';
import type { RollExpression } from '../model/rollExpressions';
import RollModeButton from './RollModeButton';

const readable = (expression: string) => expression.replaceAll('-', '−');
/** A mixed roll takes the shape of its biggest die. */
export const biggestDie = ({ groups }: DiceExpression) => dieShapeOf(groups.reduce((best, { sides }) => Math.max(best, sides), 0));

interface CheckDieProps {
  label: string;
  bonus: number;
  size?: 's' | 'l';
  /** Outlined rather than filled: a check without proficiency. */
  quiet?: boolean;
  /** Runs once the player has seen the result. */
  onReveal?: (total: number) => void;
}

/** A bonus in the shape of a d20: a click rolls the check. */
export function CheckDie({
  label, bonus, size = 's', quiet = false, onReveal,
}: CheckDieProps) {
  const { rollCheck } = useDice();
  return (
    <RollModeButton
      label={label}
      buttonLabel={t('rollNamed', { label, value: formatModifier(bonus) })}
      className={`check check--${size}`}
      quiet={quiet}
      modes={ROLL_MODES}
      onRoll={(mode) => rollCheck(label, bonus, mode, onReveal && { isFinal: true, onReveal: ({ total }) => onReveal(total) })}
    >
      <DieShape sides={20} />
      <b>{formatModifier(bonus)}</b>
    </RollModeButton>
  );
}

/** What a named action shows: the die, what it adds, and what it is for. */
export function ActionFace({ sides, value, label }: { sides: number; value: string; label: string }) {
  return (
    <>
      <DieShape sides={sides} />
      <span>
        <b>{readable(value)}</b>
        <small>{label}</small>
      </span>
    </>
  );
}

interface ExpressionButtonProps {
  roll: RollExpression;
  owner: string;
  fromSheet?: boolean;
  className: string;
  /** Runs once the player has seen the result. */
  onReveal?: () => void;
  children: (sides: number) => ReactNode;
}

function ExpressionButton({
  roll: { name, expression }, owner, fromSheet = true, className, onReveal, children,
}: ExpressionButtonProps) {
  const { rollExpression } = useDice();
  const parsed = parseDiceExpression(expression);
  if (!parsed) return null;
  const sides = biggestDie(parsed);
  const title = [owner, name.trim()].filter(Boolean).join(' · ') || readable(expression);
  const buttonLabel = t('rollNamed', { label: title, value: readable(expression) });
  if (allowsAdvantage(parsed)) {
    return (
      <RollModeButton
        label={title}
        buttonLabel={buttonLabel}
        className={className}
        sides={sides}
        modes={ROLL_MODES}
        onRoll={(mode) => rollExpression(expression, {
          name: title, mode, onReveal, fromSheet,
        })}
      >
        {children(sides)}
      </RollModeButton>
    );
  }
  return (
    <button type="button" className={className} data-sides={sides} aria-label={buttonLabel} onClick={() => rollExpression(expression, { name: title, onReveal, fromSheet })}>
      {children(sides)}
    </button>
  );
}

/** The dice of a spell, a feature or a weapon, as an action of its card. */
export function RollAct({ roll, owner, onReveal }: { roll: RollExpression; owner: string; onReveal?: () => void }) {
  return (
    <ExpressionButton roll={roll} owner={owner} className="act" onReveal={onReveal}>
      {(sides) => <ActionFace sides={sides} value={roll.expression} label={roll.name.trim() || t('roll')} />}
    </ExpressionButton>
  );
}

/** The same on a single line, for an item of the bag or a favorite roll. */
export function RollChip({ roll, owner = '', fromSheet = true }: { roll: RollExpression; owner?: string; fromSheet?: boolean }) {
  return (
    <ExpressionButton roll={roll} owner={owner} fromSheet={fromSheet} className="chip">
      {(sides) => (
        <>
          <DieShape sides={sides} />
          <span className="chip-dice">{readable(roll.expression)}</span>
          {roll.name.trim() && <span className="chip-name">{roll.name.trim()}</span>}
        </>
      )}
    </ExpressionButton>
  );
}
