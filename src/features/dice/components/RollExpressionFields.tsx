import { useId, useState } from 'react';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import Modal from '@/shared/ui/common/Modal';
import AddRowButton from '@/shared/ui/fields/AddRowButton';
import RemoveRowButton from '@/shared/ui/fields/RemoveRowButton';
import { MAX_DICE_PER_ROLL, readDiceExpression, readRollExpressions } from '../model';
import { useDice } from '../context/DiceContext';
import DieIcon from './DieIcon';

function RollExpressionButton({
  name, expression, canRoll, onRoll,
}: { name: string; expression: string; canRoll: boolean; onRoll?: () => void }) {
  const { rollExpression } = useDice();
  const formula = expression.trim();
  const label = [name.trim(), formula].filter(Boolean).join(' · ');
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
      {onRoll && <span>{formula}</span>}
    </button>
  );
}

export function RollExpressionFields({ field, name }: { field: string; name: string }) {
  const { data, update } = useSheet();
  const id = useId();
  const expressions = readRollExpressions(data, field);
  const save = (next: string[]) => update(field, next);

  return (
    <fieldset className="spell-roll-fields">
      <legend>{t('spellRolls')}</legend>
      {expressions.map((expression, index) => {
        const parsed = readDiceExpression(expression);
        const canRoll = 'expression' in parsed;
        const invalid = Boolean(expression.trim()) && !canRoll;
        const errorId = `${id}-error-${index}`;
        return (
          <div className="spell-roll-field" key={index}>
            <RollExpressionButton name={name} expression={expression} canRoll={canRoll} />
            <input
              type="text"
              className="ef"
              aria-label={t('spellRollExpression', { number: index + 1 })}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? errorId : undefined}
              placeholder="2d6+3"
              spellCheck={false}
              value={expression}
              onChange={(event) => {
                const next = [...expressions];
                next[index] = event.target.value;
                save(next);
              }}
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
      <AddRowButton label={t('addSpellRoll')} onClick={() => save([...expressions, ''])} />
    </fieldset>
  );
}

export function RollExpressionName({
  name, expressions, separateButton = false,
}: { name: string; expressions: string[]; separateButton?: boolean }) {
  const { rollExpression } = useDice();
  const [open, setOpen] = useState(false);
  const valid = expressions.filter((expression) => 'expression' in readDiceExpression(expression));
  if (!valid.length) return <strong>{name}</strong>;
  const multiple = valid.length > 1;
  const launch = () => {
    if (multiple) setOpen(true);
    else rollExpression(valid[0], `${name} · ${valid[0].trim()}`);
  };
  const buttonLabel = multiple ? t('chooseSpellRoll', { name }) : t('rollSpellExpression', { label: `${name} · ${valid[0].trim()}` });

  return (
    <>
      {separateButton && <strong>{name}</strong>}
      <button
        type="button"
        className={separateButton ? 'roll-button' : 'roll-text-button'}
        aria-label={separateButton ? buttonLabel : undefined}
        title={separateButton ? buttonLabel : undefined}
        aria-haspopup={multiple ? 'dialog' : undefined}
        onClick={launch}
      >
        {separateButton ? <DieIcon /> : <strong>{name}</strong>}
      </button>
      {multiple && (
        <Modal
          isOpen={open}
          title={t('chooseSpellRoll', { name })}
          className="app-modal--spell-choice"
          initialFocus=".spell-roll-button"
          onClose={() => setOpen(false)}
        >
          <div className="spell-choices">
            {valid.map((expression, index) => (
              <RollExpressionButton
                key={index}
                name={name}
                expression={expression}
                canRoll
                onRoll={() => setOpen(false)}
              />
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
