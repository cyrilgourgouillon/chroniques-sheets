import { useId, useState } from 'react';
import { MAX_DICE_PER_ROLL, readDiceExpression, useDice } from '@/features/dice';
import DieIcon from '@/features/dice/components/DieIcon';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { SPELLS } from '@/shared/sheet/sheetLists';
import Modal from '@/shared/ui/common/Modal';
import AddRowButton from '@/shared/ui/fields/AddRowButton';
import RemoveRowButton from '@/shared/ui/fields/RemoveRowButton';
import { spellRollExpressions } from './model';

function SpellRollButton({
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

export function SpellRollFields({ row }: { row: number }) {
  const { data, update } = useSheet();
  const id = useId();
  const field = SPELLS.field(row, 'jets');
  const name = String(data[SPELLS.field(row, 'nom')] ?? '');
  const expressions = spellRollExpressions(data, row);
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
            <SpellRollButton name={name} expression={expression} canRoll={canRoll} />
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

export function SpellRollName({ name, expressions }: { name: string; expressions: string[] }) {
  const { rollExpression } = useDice();
  const [open, setOpen] = useState(false);
  const valid = expressions.filter((expression) => 'expression' in readDiceExpression(expression));
  if (!valid.length) return <strong>{name}</strong>;
  const multiple = valid.length > 1;
  const launch = () => {
    if (multiple) setOpen(true);
    else rollExpression(valid[0], `${name} · ${valid[0].trim()}`);
  };

  return (
    <>
      <button type="button" className="roll-text-button" aria-haspopup={multiple ? 'dialog' : undefined} onClick={launch}>
        <strong>{name}</strong>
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
              <SpellRollButton key={index} name={name} expression={expression} canRoll onRoll={() => setOpen(false)} />
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
