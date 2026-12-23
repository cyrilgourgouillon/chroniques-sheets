import { t } from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';
import { useSheet } from '@/shared/sheet/SheetContext';
import {
  useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import { useDice } from '../context/DiceContext';
import type { LoggedRoll } from '../hooks/useDiceTray';
import { useDiceWarmUp } from '../hooks/useDiceWarmUp';
import { useThrowAnimation } from '../hooks/useThrowAnimation';
import { useShowThrow } from '../hooks/useThrowShown';
import { useVisibleViewport } from '../hooks/useVisibleViewport';
import { diceSetOf, type DiceSetId } from '../model/diceSets';
import { announceRoll } from '../model/rollText';
import { TRIUMPH_LIGHT } from '../model/triumphLight';
import type { CardSide } from '../scene/diceThrow';
import ThrowResultCard from './ThrowResultCard';

const RESULT_HOLD_MS = 3200;
/** A natural 20 or 1 takes the time to play its scene. */
const CRITICAL_HOLD_MS = 4200;
/** Leaves time to read the attack and roll its damage. */
const FOLLOW_UP_HOLD_MS = 6000;

interface ThrowSettings {
  dismissOnClick: boolean;
  /** The player throws the dice by hand. */
  manual: boolean;
  power: number;
  spin: number;
  size: number;
  set: DiceSetId;
}

const isFollowUp = ({ target }: Event) => target instanceof Element && target.closest('.dice-follow-up') !== null;

export default function DiceFlash() {
  const { lastRoll } = useDice();
  const { data } = useSheet();
  const set = diceSetOf(data);
  useDiceWarmUp(data.theme, set);
  const preferences = usePreferences();
  const still = preferences.reduceMotion || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  if (!lastRoll) return null;

  return (
    <DiceThrow
      key={lastRoll.id}
      roll={lastRoll}
      reduceMotion={still}
      settings={{
        dismissOnClick: preferences.dismissDiceOnClick,
        manual: preferences.manualDiceThrow,
        power: preferences.diceThrowPower / 100,
        spin: preferences.diceSpinPower / 100,
        size: preferences.diceSize / 100,
        set,
      }}
    />
  );
}

function DiceThrow({ roll, reduceMotion, settings }: { roll: LoggedRoll; reduceMotion: boolean; settings: ThrowSettings }) {
  const { reveal, cancel, roll: rollAgain } = useDice();
  const [landed, setLanded] = useState(false);
  const [cardSide, setCardSide] = useState<CardSide>('bottom');
  const [visible, setVisible] = useState(true);
  const [grabbed, setGrabbed] = useState(false);
  // Settings changed during a throw apply to the next one.
  const [{
    manual, power, spin, size, set,
  }] = useState(settings);
  const { dismissOnClick } = settings;
  const resultOnly = roll.inTray && reduceMotion && !manual;
  const settled = resultOnly || landed;
  let holdTime = roll.critical && !reduceMotion ? CRITICAL_HOLD_MS : RESULT_HOLD_MS;
  if (roll.followUp) holdTime = FOLLOW_UP_HOLD_MS;
  const scene = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const critical = settled ? roll.critical ?? undefined : undefined;

  const land = useCallback((side: CardSide) => {
    reveal(roll.id, manual);
    setCardSide(side);
    setLanded(true);
  }, [reveal, roll.id, manual]);
  const grab = useCallback(() => setGrabbed(true), []);
  const dismiss = useCallback(() => {
    reveal(roll.id);
    setVisible(false);
  }, [reveal, roll.id]);
  /** Escape gives up a throw by hand, then closes its result. */
  const leaveManualThrow = useCallback(() => {
    if (settled) setVisible(false);
    else cancel(roll.id);
  }, [settled, cancel, roll.id]);

  useVisibleViewport(manual ? dialog : overlay, visible);
  useShowThrow(visible && !resultOnly);
  useThrowAnimation(scene, roll, {
    active: visible && !resultOnly, reducedMotion: reduceMotion, manual, power, spin, size, set, onLand: land, onGrab: grab,
  });

  useLayoutEffect(() => {
    const manualDialog = dialog.current;
    manualDialog?.showModal();
    // In the top layer, the dice also fall over an open dialog, such as a rest.
    if (visible) overlay.current?.showPopover?.();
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
      leaveManualThrow();
    };
    window.addEventListener('keydown', onEscape, true);
    return () => window.removeEventListener('keydown', onEscape, true);
  }, [visible, leaveManualThrow]);

  useEffect(() => {
    if (visible && resultOnly) reveal(roll.id);
  }, [visible, resultOnly, reveal, roll.id]);

  useEffect(() => {
    if (!visible) return undefined;
    const onClick = (event: MouseEvent) => {
      if (!isFollowUp(event)) dismiss();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      // Enter still types a new line in a note and activates the damage button.
      if (event.key !== 'Enter' || event.isComposing || event.target instanceof HTMLTextAreaElement || isFollowUp(event)) return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    };
    const timer = settled ? window.setTimeout(dismiss, holdTime) : undefined;
    // A click also reaches the page. Enter only dismisses this throw.
    const dismissible = !resultOnly && (!manual || settled);
    if (dismissible && dismissOnClick) window.addEventListener('click', onClick, true);
    if (dismissible) window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [dismiss, dismissOnClick, holdTime, manual, resultOnly, settled, visible]);

  if (!visible) return null;

  const content = (
    <>
      {!resultOnly && (
        <div className="dice-backdrop" data-settled={settled} data-critique={critical} style={{ '--triumph': TRIUMPH_LIGHT[set] } as CSSProperties} aria-hidden="true" />
      )}
      <div
        className="dice-flash"
        data-settled={settled}
        data-critique={critical}
        data-still={reduceMotion || undefined}
      >
        {!resultOnly && (
          <div
            className="dice-flight"
            ref={scene}
            data-sides={roll.dice[0]?.sides}
            tabIndex={manual ? -1 : undefined}
          />
        )}
        {settled && (
          <ThrowResultCard
            roll={roll}
            side={cardSide}
            onFollowUp={() => { if (roll.followUp) rollAgain(roll.followUp, { inTray: roll.inTray }); }}
          />
        )}
        {(!roll.inTray || manual) && (
          <p role="status" className="visually-hidden">{settled ? announceRoll(roll) : ''}</p>
        )}
      </div>
      {manual && !grabbed && !settled && (
        <div className="dice-manual-tools">
          <p>{t('manualDiceThrowHint')}</p>
          <button type="button" onClick={() => cancel(roll.id)}>{t('cancel')}</button>
        </div>
      )}
    </>
  );
  const style = { '--dice-result-hold': `${holdTime}ms` } as CSSProperties;

  return createPortal(
    manual ? (
      <dialog
        className="dice-overlay dice-manual-dialog"
        ref={dialog}
        style={style}
        aria-label={t('manualDiceThrow')}
        onCancel={(event) => {
          event.preventDefault();
          leaveManualThrow();
        }}
      >
        {content}
      </dialog>
    ) : <div className="dice-overlay" ref={overlay} style={style} popover="manual">{content}</div>,
    document.body,
  );
}
