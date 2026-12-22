import { useId, useState, type ReactNode } from 'react';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import Modal from '@/shared/ui/common/Modal';
import AddRowButton from '@/shared/ui/fields/AddRowButton';
import RemoveRowButton from '@/shared/ui/fields/RemoveRowButton';
import {
  allowsAdvantage, hasSheetReference, parseDiceExpression, readDiceExpression, readRollExpressions, ROLL_MODES, withSheetValues,
  type RollExpression, type RollMode,
} from '../model';
import { expressionErrorText } from '../model/rollText';
import { useDice } from '../context/DiceContext';
import DieIcon from './DieIcon';
import { RollModeButton } from './RollButton';

function RollExpressionButton({
  name, roll, onRoll, className = 'spell-roll-button', children,
}: { name: string; roll: RollExpression; onRoll?: () => void; className?: string; children: ReactNode }) {
  const { rollExpression } = useDice();
  const formula = roll.expression.trim();
  const expression = parseDiceExpression(formula);
  const rollName = roll.name.trim();
  const label = [name.trim(), rollName, formula].filter(Boolean).join(' · ');
  const buttonLabel = label ? t('rollSpellExpression', { label }) : t('spellRolls');

  const throwDice = (mode: RollMode = 'normal') => {
    rollExpression(formula, { label, name: [name.trim(), rollName].filter(Boolean).join(' · '), mode });
    onRoll?.();
  };

  if (expression && allowsAdvantage(expression)) {
    return (
      <RollModeButton label={label} buttonLabel={buttonLabel} className={className} modes={ROLL_MODES} onRoll={throwDice}>
        {children}
      </RollModeButton>
    );
  }
  return (
    <button
      type="button"
      className={className}
      disabled={!expression}
      aria-label={buttonLabel}
      title={buttonLabel}
      onClick={() => throwDice()}
    >
      {children}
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
        const formula = withSheetValues(expression, data);
        const parsed = readDiceExpression(formula);
        const invalid = Boolean(formula) && 'error' in parsed;
        const worth = !invalid && hasSheetReference(expression);
        const noteId = `${id}-note-${index}`;
        return (
          <div className="spell-roll-field" key={index}>
            <RollExpressionButton name={name} roll={{ ...roll, expression: formula }}><DieIcon /></RollExpressionButton>
            <input
              type="text"
              className="ef"
              aria-label={t('spellRollExpression', { number: index + 1 })}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid || worth ? noteId : undefined}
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
              <p id={noteId} className="spell-roll-note" data-error="true">{expressionErrorText(parsed.error)}</p>
            )}
            {worth && <p id={noteId} className="spell-roll-note">{t('diceExpressionWorth', { expression: formula })}</p>}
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
        <RollExpressionButton key={index} name={name} roll={roll} onRoll={onRoll}>
          <DieIcon />
          <span className="spell-roll-caption">
            {roll.name.trim() && <strong>{roll.name.trim()}</strong>}
            <span>{roll.expression.trim()}</span>
          </span>
        </RollExpressionButton>
      ))}
    </div>
  );
}

/** The rolls of an entry side by side, one click away. */
export function RollExpressionChips({ name, expressions }: { name: string; expressions: RollExpression[] }) {
  return expressions.map((roll, index) => (
    <RollExpressionButton key={index} name={name} roll={roll} className="roll-chip">
      {roll.name.trim() && <span>{roll.name.trim()}</span>}
      <b>{roll.expression.trim()}</b>
    </RollExpressionButton>
  ));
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
