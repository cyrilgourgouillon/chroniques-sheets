import {
  useEffect, useId, useRef, useState,
} from 'react';
import { t } from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';
import { useSheet } from '@/shared/sheet/SheetContext';
import Icon from '@/shared/ui/common/Icon';
import { useDice } from '../context/DiceContext';
import { useNextRoll } from '../context/NextRollContext';
import { allowsAdvantage, MAX_DICE_PER_ROLL, readDiceExpression } from '../model/dice';
import { isNoDie, throwNoDie } from '../model/noDie';
import { hasSheetReference, withSheetValues } from '../model/sheetReferences';
import { announceRoll, expressionErrorText, followUpLabel } from '../model/rollText';
import BareDice from './BareDice';
import DiceFavorites from './DiceFavorites';
import NextRollPicker from './NextRollPicker';
import RollResult from './RollResult';
import SecondD20 from './SecondD20';

interface DiceTrayProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
}

/** Everything about the dice that does not fit in the bar: typed rolls, favorites and the history. */
export default function DiceTray({ isOpen, onClose, onOpenSettings }: DiceTrayProps) {
  const {
    log, rolling, roll, rollExpression, rerollDie, clear,
  } = useDice();
  const { data } = useSheet();
  const { plainSheet } = usePreferences();
  const { mode, setMode } = useNextRoll();
  const lastRoll = rolling ? null : log[0];
  const [expression, setExpression] = useState('');
  const panel = useRef<HTMLElement>(null);
  const history = useRef<HTMLDetailsElement>(null);
  const id = useId();
  const formula = withSheetValues(expression, data);
  const parsed = readDiceExpression(formula);
  const validExpression = 'expression' in parsed;
  const invalidExpression = Boolean(formula) && !validExpression;
  let expressionHint = t('diceExpressionHint', { max: MAX_DICE_PER_ROLL });
  if (invalidExpression) expressionHint = expressionErrorText(parsed.error);
  else if (hasSheetReference(expression)) expressionHint = t('diceExpressionWorth', { expression: formula });

  useEffect(() => {
    if (!isOpen) return undefined;
    const opener = document.activeElement;
    // On a phone the keyboard would hide the dice.
    const field = window.matchMedia('(pointer: coarse)').matches ? panel.current : panel.current?.querySelector<HTMLElement>('input[type="text"]');
    field?.focus({ preventScroll: true });
    return () => { if (opener instanceof HTMLElement) opener.focus({ preventScroll: true }); };
  }, [isOpen]);

  if (!isOpen) return null;

  const submitExpression = (event: React.FormEvent) => {
    event.preventDefault();
    if (!validExpression) return;
    const isCheck = allowsAdvantage(parsed.expression);
    rollExpression(formula, { inTray: true, mode: isCheck ? mode : 'normal' });
    if (isCheck) setMode('normal');
  };

  const clearHistory = () => {
    const disclosure = history.current;
    if (disclosure) {
      disclosure.open = false;
      disclosure.querySelector('summary')?.focus();
    }
    clear();
  };

  return (
    <section ref={panel} id="dice-tray" className="dice-tray" role="dialog" aria-labelledby={`${id}-title`} tabIndex={-1}>
      <header>
        <h2 id={`${id}-title`}>{t('diceRoller')}</h2>
        <button type="button" className="step" aria-label={t('diceSettings')} title={t('diceSettings')} onClick={onOpenSettings}><Icon name="settings" /></button>
        <button type="button" className="step" aria-label={t('closeDiceRoller')} onClick={onClose}>×</button>
      </header>

      <div className="phone-only tray-quick">
        <NextRollPicker />
        <BareDice />
      </div>

      <form onSubmit={submitExpression}>
        <label htmlFor={id}>{t('diceCustomRoll')}</label>
        <div className="tray-field">
          <input
            id={id}
            type="text"
            value={expression}
            onChange={(event) => setExpression(event.target.value)}
            onKeyDown={(event) => {
              // The formula is still refused, as any other that means nothing. Whoever insists gets what it is worth.
              if (event.key !== 'Enter' || event.nativeEvent.isComposing || plainSheet || !isNoDie(expression)) return;
              event.preventDefault();
              throwNoDie(expression);
            }}
            placeholder="2d6+1d8+3"
            aria-describedby={`${id}-hint`}
            aria-invalid={invalidExpression || undefined}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
          />
          <button type="submit" className="primary" disabled={!validExpression}>{t('roll')}</button>
        </div>
        <p id={`${id}-hint`} className="hint" data-error={invalidExpression || undefined}>{expressionHint}</p>
      </form>

      <DiceFavorites expression={expression} valid={validExpression} />

      <div className="tray-last" data-empty={!lastRoll || undefined}>
        <h3>{t('diceLatestRoll')}</h3>
        {lastRoll ? (
          <div key={lastRoll.id}>
            <RollResult roll={lastRoll} pick={lastRoll.isFinal ? undefined : { onReroll: (place) => rerollDie(lastRoll, place) }} />
            <div className="tray-actions">
              <button type="button" className="quiet" onClick={() => roll(lastRoll.request, { inTray: true })}>{t('diceReroll')}</button>
              {lastRoll.followUp && (
                <button type="button" className="quiet" onClick={() => { if (lastRoll.followUp) roll(lastRoll.followUp, { inTray: true }); }}>{followUpLabel(lastRoll)}</button>
              )}
            </div>
            <SecondD20 roll={lastRoll} />
          </div>
        ) : <p className="hint">{t(rolling ? 'diceRolling' : 'diceEmpty')}</p>}
        <div className="visually-hidden" role="status" aria-atomic="true">
          {lastRoll?.inTray && <span key={lastRoll.id}>{announceRoll(lastRoll)}</span>}
        </div>
      </div>

      <details className="tray-log" ref={history}>
        <summary>
          {t('rollHistory')}
          <b>{log.length}</b>
        </summary>
        {log.length > 0 ? (
          <>
            <ol>{log.map((entry) => <li key={entry.id}><RollResult roll={entry} /></li>)}</ol>
            <button type="button" className="quiet" onClick={clearHistory}>{t('clearHistory')}</button>
          </>
        ) : <p className="hint">{t('diceHistoryEmpty')}</p>}
      </details>
    </section>
  );
}
