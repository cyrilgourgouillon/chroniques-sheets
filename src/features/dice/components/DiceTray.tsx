import {
  useEffect, useId, useRef, useState,
} from 'react';
import Modal from '@/shared/ui/common/Modal';
import { t } from '@/shared/i18n';
import DieButton from './DieButton';
import DieIcon from './DieIcon';
import DiceFavorites from './DiceFavorites';
import RollResult from './RollResult';
import { CRITICAL_LABELS, DICE_TYPES } from '../model/diceTypes';
import { criticalOf, MAX_DICE_PER_ROLL, readDiceExpression } from '../model/dice';
import { useDice } from '../context/DiceContext';

export default function DiceTray({ open, onToggle, onOpenSettings }) {
  const {
    log, rolling, rollDice, rollExpression, reroll, clear,
  } = useDice();
  const lastRoll = rolling ? null : log[0];
  const settingsLabel = t('diceSettings');
  const [expression, setExpression] = useState('');
  const launcher = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const history = useRef<HTMLDetailsElement>(null);
  const expressionId = useId();
  const parsed = readDiceExpression(expression);
  const validExpression = 'expression' in parsed;
  const invalidExpression = Boolean(expression.trim()) && !validExpression;
  const critical = lastRoll && criticalOf(lastRoll);
  let expressionHint = t('diceExpressionHint', { max: MAX_DICE_PER_ROLL });
  if (invalidExpression) {
    expressionHint = parsed.error === 'limit'
      ? t('diceExpressionLimit', { max: MAX_DICE_PER_ROLL })
      : t('diceExpressionInvalid');
  }

  useEffect(() => {
    const content = panel.current;
    if (!open || !content) return undefined;
    content.querySelector<HTMLElement>('.dice-quick-button')?.focus({ preventScroll: true });

    const restoreFocus = (event: KeyboardEvent) => {
      // The app handles dismissal. Restore focus before the panel is removed.
      if (event.key === 'Escape') launcher.current?.focus({ preventScroll: true });
    };
    const dialog = content.closest('[role="dialog"]');
    dialog?.addEventListener('keydown', restoreFocus);
    return () => dialog?.removeEventListener('keydown', restoreFocus);
  }, [open]);

  const close = () => {
    launcher.current?.focus({ preventScroll: true });
    onToggle();
  };

  const submitExpression = (event: React.FormEvent) => {
    event.preventDefault();
    if (validExpression) rollExpression(expression, undefined, { inTray: true });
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
    <div className="dice-widget" id="section-des">
      <button
        ref={launcher}
        type="button"
        className="dice-launcher"
        data-tooltip={t('diceRoller')}
        aria-controls="dice-panel-dialog"
        aria-expanded={open}
        onClick={onToggle}
      >
        <DieIcon />
        <span>{t('diceRoller')}</span>
        <span className="dice-launcher-short-label" aria-hidden="true">{t('diceLauncherShort')}</span>
      </button>
      <Modal
        id="dice-panel-dialog"
        isOpen={open}
        onClose={close}
        presentation="popup"
        title={t('diceRoller')}
        closeLabel={t('closeDiceRoller')}
        className="app-modal-popup--dice"
        headerActions={(
          <button
            type="button"
            className="dice-settings-button"
            title={settingsLabel}
            aria-label={settingsLabel}
            aria-haspopup="dialog"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              onOpenSettings();
            }}
          >
            <span aria-hidden="true">⚙︎</span>
          </button>
        )}
      >
        <div className="dice-panel" ref={panel}>
          <div className="dice-result" data-critique={critical || undefined}>
            <DieIcon className="dice-result-mark" />
            <div className="dice-result-header">
              <h3>{t('diceLatestRoll')}</h3>
              {lastRoll && (
                <button type="button" className="dice-reroll" onClick={() => reroll(lastRoll)}>
                  <span aria-hidden="true">↻</span>
                  {t('diceReroll')}
                </button>
              )}
            </div>
            {lastRoll ? (
              <div className="dice-last" key={lastRoll.id}>
                <RollResult roll={lastRoll} />
              </div>
            ) : <p className="dice-empty">{t(rolling ? 'diceRolling' : 'diceEmpty')}</p>}
            <div className="dice-announcement" role="status" aria-atomic="true">
              {lastRoll?.inTray && (
                <span key={lastRoll.id}>
                  {t('rollAnnouncement', { label: lastRoll.label, total: lastRoll.total })}
                  {critical && `, ${t(CRITICAL_LABELS[critical])}`}
                </span>
              )}
            </div>
          </div>

          <div className="dice-quick">
            <h3>{t('diceQuickRoll')}</h3>
            <div className="dice-tray">
              {DICE_TYPES.map(({ sides, shape }) => (
                <DieButton key={sides} sides={sides} shape={shape} onClick={() => rollDice(sides)} />
              ))}
            </div>
          </div>

          <form className="dice-expression" onSubmit={submitExpression}>
            <label htmlFor={expressionId}>{t('diceCustomRoll')}</label>
            <div className="dice-expression-controls">
              <input
                id={expressionId}
                value={expression}
                onChange={(event) => setExpression(event.target.value)}
                placeholder="2d6+1d8+3"
                aria-describedby={`${expressionId}-hint`}
                aria-invalid={invalidExpression || undefined}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="go"
              />
              <button type="submit" className="dice-submit" disabled={!validExpression}>
                {t('roll')}
              </button>
            </div>
            <p id={`${expressionId}-hint`} className="dice-expression-hint" data-error={invalidExpression || undefined}>
              {expressionHint}
            </p>
          </form>

          <DiceFavorites expression={expression} valid={validExpression} />

          <details className="dice-log" ref={history}>
            <summary>
              {t('rollHistory')}
              <span className="dice-log-count">{log.length}</span>
            </summary>
            {log.length > 0 ? (
              <>
                <ol className="dice-log-list">
                  {log.map((roll) => <li key={roll.id}><RollResult roll={roll} /></li>)}
                </ol>
                <button type="button" className="dice-clear" onClick={clearHistory}>{t('clearHistory')}</button>
              </>
            ) : <p className="dice-log-empty">{t('diceHistoryEmpty')}</p>}
          </details>
        </div>
      </Modal>
    </div>
  );
}
