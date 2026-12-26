import { t } from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import {
  useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import { useDice } from '../context/DiceContext';
import type { LoggedRoll } from '../hooks/useDiceTray';
import { useDiceWarmUp } from '../hooks/useDiceWarmUp';
import { useSetColors } from '../hooks/useSetColors';
import { useThrowAnimation } from '../hooks/useThrowAnimation';
import { useShowThrow, useThrowShown } from '../hooks/useThrowShown';
import { useVisibleViewport } from '../hooks/useVisibleViewport';
import { CONJUNCTION_MS, showsConjunction } from '../model/conjunction';
import { freshCritical } from '../model/dice';
import { askedColorOf, type DiceSetId } from '../model/diceSets';
import { diceSetOf, hasRandomDice, randomDiceFor } from '../model/randomDice';
import { announceRoll } from '../model/rollText';
import type { CardSide } from '../scene/diceThrow';
import SecondD20 from './SecondD20';
import ThrowResultCard from './ThrowResultCard';

const RESULT_HOLD_MS = 3200;
/** A natural 20 or 1 takes the time to play its scene. */
const CRITICAL_HOLD_MS = 4560;
/** Leaves time to read the attack and roll its damage. */
const FOLLOW_UP_HOLD_MS = 6000;
/** Leaves time to remember an advantage, or to pick a die that may be thrown again. */
const SECOND_THOUGHTS_HOLD_MS = 4600;

interface ThrowSettings {
  /** Without it, the card of the result is all that shows. */
  isAnimated: boolean;
  dismissOnClick: boolean;
  /** A natural 20 and a natural 1 play their scene. */
  effects: boolean;
  /** The player throws the dice by hand. */
  manual: boolean;
  power: number;
  spin: number;
  size: number;
  set: DiceSetId;
}

const isFollowUp = ({ target }: Event) => target instanceof Element && target.closest('.dice-follow-up, .second-d20, .dice-again, button.fallen-die') !== null;

export default function DiceFlash() {
  const { lastRoll } = useDice();
  const { data } = useSheet();
  const isShown = useThrowShown();
  // A die that is thrown again stays among the others, and so do they.
  const table = lastRoll?.table ?? lastRoll?.id;
  const thrown = table !== undefined && hasRandomDice(data) ? randomDiceFor(table) : undefined;
  const set = thrown ?? diceSetOf(data);
  const preferences = usePreferences();
  const still = preferences.reduceMotion || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const isAnimated = preferences.animatedDice;
  // The next ones are only made ready once those on the table are gone.
  useDiceWarmUp(`${fieldText(data.theme)} ${askedColorOf(data) ?? ''}`, isShown ? set : diceSetOf(data), { hasScenes: preferences.criticalEffects && !still, isAnimated });
  if (!lastRoll) return null;

  return (
    <DiceThrow
      key={table}
      roll={lastRoll}
      reduceMotion={still}
      settings={{
        isAnimated,
        dismissOnClick: preferences.dismissDiceOnClick || !isAnimated,
        effects: preferences.criticalEffects && isAnimated,
        manual: preferences.manualDiceThrow && isAnimated,
        power: preferences.diceThrowPower / 100,
        spin: preferences.diceSpinPower / 100,
        size: preferences.diceSize / 100,
        set,
      }}
    />
  );
}

function DiceThrow({ roll, reduceMotion, settings }: { roll: LoggedRoll; reduceMotion: boolean; settings: ThrowSettings }) {
  const {
    reveal, cancel, roll: rollAgain, rerollDie,
  } = useDice();
  const [landedRoll, setLandedRoll] = useState<number | null>(null);
  /** The roll whose dice the mouse is on. */
  const [aimedRoll, setAimedRoll] = useState<number | null>(null);
  const [cardSide, setCardSide] = useState<CardSide>('bottom');
  const [visible, setVisible] = useState(true);
  const [grabbed, setGrabbed] = useState(false);
  // Settings changed during a throw apply to the next one.
  const [{
    isAnimated, effects, manual, power, spin, size, set,
  }] = useState(settings);
  /** One die of a roll that has already been read. It leaves by itself, even when the others were thrown by hand. */
  const isAgain = roll.table !== undefined;
  const { dismissOnClick } = settings;
  const { light, dressCard } = useSetColors(set);
  // Two dice that did not fall together do not stop the sky.
  const [hasConjunction] = useState(() => effects && !reduceMotion && !roll.completes && showsConjunction(roll, set));
  // The tray shows it already.
  const resultOnly = roll.inTray && (reduceMotion || !isAnimated) && !manual;
  const hasTable = isAnimated && !resultOnly;
  const settled = resultOnly || landedRoll === roll.id;
  // Once the sheet has changed, or while the sky is busy with them, the dice are left alone.
  const canReroll = !roll.isFinal && !hasConjunction;
  const isHeld = settled && aimedRoll === roll.id;
  let holdTime = canReroll ? SECOND_THOUGHTS_HOLD_MS : RESULT_HOLD_MS;
  if (freshCritical(roll) && effects && !reduceMotion) holdTime = CRITICAL_HOLD_MS;
  if (roll.followUp) holdTime = FOLLOW_UP_HOLD_MS;
  if (hasConjunction) holdTime = CONJUNCTION_MS;
  const scene = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const critical = settled ? roll.critical ?? undefined : undefined;

  const land = useCallback((side: CardSide) => {
    reveal(roll.id, manual && !isAgain);
    setCardSide(side);
    setLandedRoll(roll.id);
  }, [reveal, roll.id, manual, isAgain]);
  const reroll = useCallback((place: number) => rerollDie(roll, place, true), [rerollDie, roll]);
  const aim = useCallback((isAimed: boolean) => setAimedRoll(isAimed ? roll.id : null), [roll.id]);
  const grab = useCallback(() => setGrabbed(true), []);
  const dismiss = useCallback(() => {
    reveal(roll.id);
    setVisible(false);
  }, [reveal, roll.id]);
  /** No roll is left of dice that were never thrown. */
  const endRitual = useCallback(() => cancel(roll.id), [cancel, roll.id]);
  /** Escape gives up a throw by hand, then closes its result. */
  const leaveManualThrow = useCallback(() => {
    if (settled || isAgain) dismiss();
    else cancel(roll.id);
  }, [settled, isAgain, dismiss, cancel, roll.id]);

  useVisibleViewport(manual ? dialog : overlay, visible);
  useShowThrow(visible && !resultOnly);
  const { uncover, point } = useThrowAnimation(scene, roll, {
    active: visible && !resultOnly,
    isAnimated,
    effects,
    reducedMotion: reduceMotion,
    manual: manual && !isAgain,
    power,
    spin,
    size,
    set,
    hasConjunction,
    onLand: land,
    onGrab: grab,
    onRitualEnd: endRitual,
    onReroll: canReroll ? reroll : undefined,
    onAim: aim,
  });

  // Each die has to show for it to be picked.
  useLayoutEffect(() => {
    const card = settled && canReroll && hasTable ? scene.current?.parentElement?.querySelector('.result-card') : null;
    if (card) uncover(card);
  }, [settled, canReroll, hasTable, uncover]);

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
    // The dark lies over the page: nothing under it is clicked for as long as the dice are there. A result alone lets the click through.
    const surface = hasTable ? dialog.current ?? overlay.current ?? window : window;
    const onClick = (event: Event) => {
      // The dice have left with the first half of a double click. The other half is not for them.
      const isSecondHalf = !settled && event instanceof MouseEvent && event.detail > 1;
      if (!isSecondHalf && !isFollowUp(event)) dismiss();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      // Enter still types a new line in a note and activates the damage button.
      if (event.key !== 'Enter' || event.isComposing || event.target instanceof HTMLTextAreaElement || isFollowUp(event)) return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    };
    const timer = settled && !isHeld ? window.setTimeout(dismiss, holdTime) : undefined;
    const dismissible = !resultOnly && (!manual || settled || isAgain);
    if (dismissible && dismissOnClick) surface.addEventListener('click', onClick, true);
    if (dismissible) window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.clearTimeout(timer);
      surface.removeEventListener('click', onClick, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [dismiss, dismissOnClick, hasTable, holdTime, isAgain, isHeld, manual, resultOnly, settled, visible]);

  if (!visible) return null;

  const content = (
    <>
      {hasTable && (
        <div className="dice-backdrop" data-solid data-set={set} data-settled={settled} data-held={isHeld || undefined} data-again={isAgain || undefined} data-critique={effects && !hasConjunction && freshCritical(roll) ? critical : undefined} data-conjunction={(settled && hasConjunction) || undefined} aria-hidden="true" />
      )}
      <div
        className="dice-flash"
        data-settled={settled}
        data-held={isHeld || undefined}
        data-critique={critical}
        data-still={reduceMotion || !effects || undefined}
      >
        {hasTable && (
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
            set={set}
            pick={canReroll ? {
              onReroll: reroll,
              onPoint: (place) => {
                aim(place !== undefined);
                point(place);
              },
              isDouble: hasTable,
            } : undefined}
            onDress={dressCard}
            onFollowUp={() => { if (roll.followUp) rollAgain(roll.followUp, { inTray: roll.inTray }); }}
          >
            <SecondD20 roll={roll} />
          </ThrowResultCard>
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
  const style = { '--dice-result-hold': `${holdTime}ms`, ...light } as CSSProperties;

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
