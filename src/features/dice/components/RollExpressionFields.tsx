import { useId, useState } from 'react';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import Modal from '@/shared/ui/common/Modal';
import AddRowButton from '@/shared/ui/fields/AddRowButton';
import RemoveRowButton from '@/shared/ui/fields/RemoveRowButton';
import {
  MAX_DICE_PER_ROLL, readDiceExpression, readRollExpressions, type RollExpression,
} from '../model';
import { useDice } from '../context/DiceContext';
import DieIcon from './DieIcon';

function RollExpressionButton({
  name, roll, canRoll, onRoll,
}: { name: string; roll: RollExpression; canRoll: boolean; onRoll?: () => void }) {
  const { rollExpression } = useDice();
  const formula = roll.expression.trim();
  const rollName = roll.name.trim();
  const label = [name.trim(), rollName, formula].filter(Boolean).join(' · ');
  const buttonLabel = label ? t('rollSpellExpression', { label }) : t('spellRolls');

  return (
    <button
      type="button"
      className="spell-roll-button"
      disabled={!canRoll}
      aria-label={buttonLabel}
      title={buttonLabel}
      onClick={() => {
        rollExpression(formula, label);
        onRoll?.();
      }}
    >
      <DieIcon />
      {onRoll && (
        <span className="spell-roll-caption">
          {rollName && <strong>{rollName}</strong>}
          <span>{formula}</span>
        </span>
      )}
    </button>
  );
}

export function RollExpressionFields({ field, name }: { field: string; name: string }) {
  const { data, update } = useSheet();
  const id = useId();
  const expressions = readRollExpressions(data, field);
  const save = (next: RollExpression[]) => update(field, next.map((roll) => (roll.name ? roll : roll.expression)));
  const updateRoll = (index: number, changes: Partial<RollExpression>) => {
    const next = [...expressions];
    next[index] = { ...next[index], ...changes };
    save(next);
  };

  return (
    <fieldset className="spell-roll-fields">
      <legend>{t('spellRolls')}</legend>
      {expressions.map((roll, index) => {
        const { expression } = roll;
        const parsed = readDiceExpression(expression);
        const canRoll = 'expression' in parsed;
        const invalid = Boolean(expression.trim()) && !canRoll;
        const errorId = `${id}-error-${index}`;
        return (
          <div className="spell-roll-field" key={index}>
            <RollExpressionButton name={name} roll={roll} canRoll={canRoll} />
            <input
              type="text"
              className="ef"
              aria-label={t('spellRollExpression', { number: index + 1 })}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? errorId : undefined}
              placeholder="2d6+3"
              spellCheck={false}
              value={expression}
              onChange={(event) => updateRoll(index, { expression: event.target.value })}
            />
            <input
              type="text"
              className="ef"
              aria-label={t('spellRollName', { number: index + 1 })}
              placeholder={t('spellRollNamePlaceholder')}
              value={roll.name}
              onChange={(event) => updateRoll(index, { name: event.target.value })}
            />
            <RemoveRowButton
              label={t('deleteSpellRoll', { number: index + 1 })}
              onClick={() => save(expressions.filter((_, position) => position !== index))}
            />
            {invalid && (
              <p id={errorId} className="spell-roll-error">
                {parsed.error === 'limit'
                  ? t('diceExpressionLimit', { max: MAX_DICE_PER_ROLL })
                  : t('diceExpressionInvalid')}
              </p>
            )}
          </div>
        );
      })}
      <AddRowButton label={t('addSpellRoll')} onClick={() => save([...expressions, { expression: '', name: '' }])} />
    </fieldset>
  );
}

export function RollExpressionChoices({
  name, expressions, onRoll,
}: { name: string; expressions: RollExpression[]; onRoll: () => void }) {
  if (!expressions.length) return null;
  return (
    <div className="spell-choices" role="group" aria-label={t('spellRolls')}>
      {expressions.map((roll, index) => (
        <RollExpressionButton key={index} name={name} roll={roll} canRoll onRoll={onRoll} />
      ))}
    </div>
  );
}

export function RollExpressionName({ name, expressions }: { name: string; expressions: RollExpression[] }) {
  const [open, setOpen] = useState(false);
  if (!expressions.length) return <strong>{name}</strong>;
  const close = () => setOpen(false);

  return (
    <>
      <button type="button" className="roll-text-button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <strong>{name}</strong>
      </button>
      <Modal
        isOpen={open}
        title={t('chooseSpellRoll', { name })}
        className="app-modal--spell-choice"
        initialFocus=".spell-roll-button"
        onClose={close}
      >
        <RollExpressionChoices name={name} expressions={expressions} onRoll={close} />
      </Modal>
    </>
  );
}
