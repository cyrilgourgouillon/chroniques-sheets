import {
  biggestDie, DieShape, expressionErrorText, hasSheetReference, readDiceExpression, readRollExpressions, withSheetValues, type RollExpression,
} from '@/features/dice';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';

const QUICK_DICE = [4, 6, 8, 10, 12, 20];

/** Dice, a name, and what it is worth today. */
export default function RollsEditor({ field, suggestion }: { field: string; suggestion: string }) {
  const { data, update } = useSheet();
  const rolls = readRollExpressions(data, field);
  const save = (next: RollExpression[]) => update(field, next.map((roll) => (roll.name ? roll : roll.expression)));
  return (
    <div className="rolls">
      {rolls.map((roll, index) => {
        const formula = withSheetValues(roll.expression, data);
        const read = readDiceExpression(formula);
        const error = formula && 'error' in read ? read.error : null;
        const change = (changes: Partial<RollExpression>) => save(rolls.map((item, at) => (at === index ? { ...item, ...changes } : item)));
        return (
          <div className="roll-row" key={index} data-sides={'expression' in read ? biggestDie(read.expression) : 20} data-invalid={error !== null || undefined}>
            <DieShape sides={'expression' in read ? biggestDie(read.expression) : 20} />
            <input
              value={roll.expression}
              aria-label={t('spellRollExpression', { number: index + 1 })}
              aria-invalid={error !== null || undefined}
              placeholder="2d6+3"
              spellCheck={false}
              autoCapitalize="off"
              onChange={(event) => change({ expression: event.target.value })}
            />
            <input value={roll.name} aria-label={t('spellRollName', { number: index + 1 })} placeholder={suggestion} onChange={(event) => change({ name: event.target.value })} />
            <button type="button" className="step" aria-label={t('deleteSpellRoll', { number: index + 1 })} onClick={() => save(rolls.filter((_, at) => at !== index))}>×</button>
            {error && <p data-error>{expressionErrorText(error)}</p>}
            {!error && hasSheetReference(roll.expression) && <p>{t('diceExpressionWorth', { expression: formula })}</p>}
          </div>
        );
      })}
      <div className="roll-add">
        <span>{t(rolls.length ? 'addAnotherRoll' : 'addDice')}</span>
        {QUICK_DICE.map((sides) => (
          <button key={sides} type="button" data-sides={sides} aria-label={t('addNamedDie', { sides })} onClick={() => save([...rolls, { expression: `1d${sides}`, name: '' }])}>
            <DieShape sides={sides} />
            <b>{sides}</b>
          </button>
        ))}
      </div>
    </div>
  );
}
