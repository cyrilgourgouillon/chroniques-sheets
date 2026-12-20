import { t } from '@/shared/i18n';
import { formatModifier } from '@/shared/utils/formatModifier';
import {
  useEffect, useLayoutEffect, useRef, useState,
} from 'react';
import { createPortal } from 'react-dom';
import { criticalOf, isDieDropped, parseDiceExpression } from '../model/dice';
import { useDice } from '../context/DiceContext';
import { CRITICAL_LABELS } from '../model/diceTypes';

const RESULT_HOLD_MS = 3200;

function flightLabel(label: string) {
  const separator = ' · ';
  const lastSeparator = label.lastIndexOf(separator);
  const formulaStart = lastSeparator < 0 ? 0 : lastSeparator + separator.length;
  const expression = parseDiceExpression(label.slice(formulaStart));
  if (!expression) return label;
  const diceTerms = expression.groups
    .map(({ count, sides }) => `${count === 1 ? '' : count}d${sides}`)
    .join(' + ');
  return label.slice(0, formulaStart) + diceTerms;
}

/** Read by screen readers, invisible on screen. */
const VISUALLY_HIDDEN = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
} as const;

export default function DiceFlash({
  reduceMotion = false, dismissOnClick = true, manual = false, power = 1, spin = 1, size = 1,
}) {
  const { lastRoll, reveal, cancel } = useDice();
  const still = reduceMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!lastRoll) return null;

  return (
    <DieThrow
      key={lastRoll.id}
      roll={lastRoll}
      reduceMotion={still}
      dismissOnClick={dismissOnClick}
      manual={manual}
      reveal={reveal}
      cancel={cancel}
      power={power}
      spin={spin}
      size={size}
    />
  );
}

function DieThrow({
  roll, reduceMotion, dismissOnClick, manual, reveal, cancel, power, spin, size,
}) {
  const [landed, setLanded] = useState(false);
  const [visible, setVisible] = useState(true);
  const [launch] = useState(() => ({
    power, spin, size, manual,
  }));
  const resultOnly = roll.inTray && reduceMotion && !launch.manual;
  const settled = resultOnly || landed;
  const scene = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const modifierText = useRef<HTMLSpanElement>(null);
  const critical = criticalOf(roll);
  const state = (settled && critical) || undefined;
  const firstSides = roll.dieSides?.[0] ?? roll.sides;
  const modifier = roll.modifier === 0 ? '' : formatModifier(roll.modifier).replace('-', '−');
  const total = String(roll.total);

  useLayoutEffect(() => {
    const manualDialog = dialog.current;
    manualDialog?.showModal();
    return () => manualDialog?.close();
  }, [visible]);
  // Handle Escape before the underlying tray when the manual dialog has focus.
  useLayoutEffect(() => {
    const manualDialog = dialog.current;
    if (!visible || !manualDialog) return undefined;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing || !manualDialog.matches(':modal') || !manualDialog.contains(document.activeElement)) return;
      event.preventDefault();
      event.stopPropagation();
      if (settled) setVisible(false);
      else cancel(roll.id);
    };
    window.addEventListener('keydown', onEscape, true);
    return () => window.removeEventListener('keydown', onEscape, true);
  }, [visible, settled, cancel, roll.id]);

  useLayoutEffect(() => {
    const element = dialog.current ?? overlay.current;
    const viewport = window.visualViewport;
    if (!visible || !element || !viewport) return undefined;
    // Safari's toolbars can move the visible viewport without resizing the document.
    const syncViewport = () => {
      element.style.left = `${viewport.offsetLeft}px`;
      element.style.top = `${viewport.offsetTop}px`;
      element.style.width = `${viewport.width}px`;
      element.style.height = `${viewport.height}px`;
    };
    syncViewport();
    viewport.addEventListener('resize', syncViewport);
    viewport.addEventListener('scroll', syncViewport);
    return () => {
      viewport.removeEventListener('resize', syncViewport);
      viewport.removeEventListener('scroll', syncViewport);
    };
  }, [visible]);

  useEffect(() => {
    if (!visible) return undefined;
    if (resultOnly) {
      reveal(roll.id);
      return undefined;
    }

    const host = scene.current;
    if (!host) return undefined;
    let cancelled = false;
    let animation: Awaited<ReturnType<typeof import('./dieAnimation').createDieAnimation>>;
    const land = () => {
      if (cancelled) return;
      reveal(roll.id);
      setLanded(true);
    };

    // The renderer is loaded on demand. The textual result also works without it.
    import('./dieAnimation')
      .then(({ createDieAnimation }) => {
        if (cancelled) return null;
        const dice = roll.dice.map((value, index) => ({
          sides: roll.dieSides?.[index] ?? roll.sides,
          value,
          dropped: isDieDropped(roll, index),
        }));
        return createDieAnimation(host, dice, critical, modifierText.current, reduceMotion, launch);
      })
      .then((loaded) => {
        if (cancelled) {
          loaded?.destroy();
          return;
        }
        if (loaded) {
          animation = loaded;
          animation.play(land);
        }
      })
      .catch(land);

    return () => {
      cancelled = true;
      animation?.destroy();
    };
  }, [critical, launch, reduceMotion, resultOnly, reveal, roll, visible]);

  useEffect(() => {
    if (!visible) return undefined;
    const dismiss = () => {
      reveal(roll.id);
      setVisible(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    };
    const timer = settled ? window.setTimeout(dismiss, RESULT_HOLD_MS) : undefined;
    // A click also reaches the page. Enter only dismisses this throw.
    const dismissible = !resultOnly && (!launch.manual || settled);
    if (dismissible && dismissOnClick) window.addEventListener('click', dismiss, true);
    if (dismissible) window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('click', dismiss, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [dismissOnClick, launch.manual, resultOnly, reveal, roll.id, settled, visible]);

  if (!visible) return null;

  const content = (
    <>
      {!resultOnly && (
        <div className="dice-backdrop" data-settled={settled} data-critique={state} aria-hidden="true" />
      )}
      <div
        className="dice-flash"
        data-settled={settled}
        data-critique={state}
        data-still={reduceMotion || undefined}
        data-result-only={resultOnly || undefined}
      >
        {!resultOnly && (
          <>
            <div className="dice-flight" ref={scene} data-sides={firstSides} />
            <div className="dice-flash-label" aria-hidden="true">{flightLabel(roll.label)}</div>
            {modifier && (
              <span
                ref={modifierText}
                className="dice-flight-modifier"
                style={{ fontSize: `clamp(10px, ${48 / modifier.length}vw, 16px)` }}
                aria-hidden="true"
              >
                {modifier}
              </span>
            )}
          </>
        )}
        <div className="dice-flash-result" aria-hidden="true">
          {state && (
            <div className="dice-critical-title">
              {t(state === 'reussite' ? 'criticalHitTitle' : 'criticalFailureTitle')}
            </div>
          )}
          <div
            className="dice-flash-total"
            style={{ fontSize: `min(clamp(44px, 10vmin, 68px), calc((100vw - 40px) * ${1.5 / total.length}))` }}
          >
            {total}
          </div>
        </div>
        {(!roll.inTray || launch.manual) && (
          <p role="status" style={VISUALLY_HIDDEN}>
            {settled ? `${t('rollAnnouncement', { label: roll.label, total: roll.total })}${critical ? `, ${t(CRITICAL_LABELS[critical])}` : ''}` : ''}
          </p>
        )}
      </div>
      {launch.manual && !settled && (
        <div className="dice-manual-tools">
          <p>{t('manualDiceThrowHint')}</p>
          <button type="button" onClick={() => cancel(roll.id)}>{t('cancel')}</button>
        </div>
      )}
    </>
  );

  return createPortal(
    launch.manual ? (
      <dialog
        className="dice-overlay dice-manual-dialog"
        ref={dialog}
        aria-label={t('manualDiceThrow')}
        onCancel={(event) => {
          event.preventDefault();
          if (settled) setVisible(false);
          else cancel(roll.id);
        }}
      >
        {content}
      </dialog>
    ) : <div className="dice-overlay" ref={overlay}>{content}</div>,
    document.body,
  );
}
