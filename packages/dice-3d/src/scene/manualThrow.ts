import { AdditiveBlending } from 'three';
import type { TranslateControl } from './labels';
import { attractionAfter, HOLD_SECONDS, readOmens } from '../model/conjunction';
import { isStandardDie } from '../model/dieMesh';
import {
  MAX_THROW_SPEED, type LaunchPoint, type TablePoint, type ThrowMotion,
} from '../model/throwPhysics';
import { approach } from './approach';
import { handReach, restingSpots, type TableLayout } from './diceLayout';
import type { DiceStage } from './diceStage';
import type { DieFigure, DieResult } from './dieFigure';
import { createGlow } from './glow';
import { createHandful } from './handful';
import { createHeldMotion } from './heldMotion';
import { createManualDieControl, type DieRelease, type DragOffset } from './manualDieControl';

/** Speeds in die radii per second. The slowest throw still tips the dice over. */
const KEYBOARD_THROW_SPEED = 25;
const MIN_THROW_SPEED = 3;
/** After a slow frame, the held dice carry on from where they were. */
const LONGEST_STEP_SECONDS = 0.05;
/** Light under a die, while it waits, once it can be grabbed, and when it follows the held one. */
const HALO = { waiting: 0.5, active: 0.95, following: 0.2 };
const HALO_LAG = 0.09;
/** A hand is never quite still, and a finger even less. */
const TREMBLES_WITHIN_PX = 14;
/** Two dice that attract each other take their time. Let go, they jump apart. */
const ATTRACTION_LAG = 0.35;
const LONGEST_WAIT_SECONDS = 0.25;

function controlLabels(t: TranslateControl, { sides, percentile }: DieResult): [label: string, face: string] {
  if (percentile === 'tens') return [t('rollPercentileTens'), 'd%'];
  if (percentile === 'ones') return [t('rollPercentileOnes'), 'd10'];
  return [t('rollDie', { sides }), `d${sides}`];
}

function throwMotion({ direction, speed }: DieRelease, origins: LaunchPoint[], held: number, unit: number): ThrowMotion['gesture'] {
  const aimed = direction.x !== 0 || direction.y !== 0;
  // Without a direction, as from the keyboard, the dice cross the table.
  const heading = aimed ? Math.atan2(-direction.y, direction.x) : Math.atan2(-origins[held].y, -origins[held].x);
  return {
    origins,
    heading,
    speed: speed === undefined ? KEYBOARD_THROW_SPEED : Math.min(MAX_THROW_SPEED, Math.max(MIN_THROW_SPEED, speed / unit)),
  };
}

/** Dice waiting to be picked up. Grabbing one gathers the whole roll in the hand. */
export function createManualThrow({
  t, host, stage, dice, figures, still, getLayout, invalidate, onGrab, onThrow, onAligned,
}: {
  t: TranslateControl;
  host: HTMLElement;
  stage: DiceStage;
  dice: DieResult[];
  figures: DieFigure[];
  /** Reduced motion: neither pulse nor rotation. */
  still: boolean;
  getLayout: () => TableLayout;
  invalidate: () => void;
  onGrab: () => void;
  onThrow: (gesture: ThrowMotion['gesture']) => void;
  /** The two d20 were held still, by night, for as long as it takes. */
  onAligned: () => void;
}) {
  const glow = createGlow([255, 209, 92], { core: 0.45, blending: AdditiveBlending });
  const halos = figures.map(() => {
    const halo = glow.add(stage.scene);
    halo.scale.setScalar(3.3);
    return halo;
  });
  const createdAt = performance.now();
  /** A player who wants no motion keeps the dice flat in the hand. */
  const motions = still ? undefined : figures.map(({ flat }) => createHeldMotion(flat));
  const homes = () => restingSpots(dice.length, getLayout());
  const handful = createHandful(figures.map(({ girth }) => girth), homes(), { stir: still ? 0 : 1 });
  const lights = figures.map(() => HALO.waiting);
  /** The die the player holds, where it was picked up, and how far it has been carried. */
  let hand: { held: number; from: TablePoint; offset: DragOffset } | undefined;
  let lastDrawnAt: number | undefined;
  let isOver = false;
  const isPair = dice.length === 2 && dice.every(({ sides }) => sides === 20);
  /** Where the hand stopped, for how many seconds, and how close the two dice have come since. */
  let rest: { at: DragOffset; seconds: number; isRefused: boolean } | undefined;
  let attraction = 0;

  /** Nothing tells that it can be done. By day, or as soon as the hand moves, nothing happens. */
  const holdStill = (seconds: number) => {
    const { ritual } = readOmens();
    if (!hand || !isPair || !ritual) rest = undefined;
    else if (!rest || Math.hypot(hand.offset.x - rest.at.x, hand.offset.y - rest.at.y) > TREMBLES_WITHIN_PX) rest = { at: hand.offset, seconds: 0, isRefused: rest?.isRefused ?? false };
    else if (!rest.isRefused) {
      rest.seconds += seconds;
      if (rest.seconds >= HOLD_SECONDS) {
        if (ritual?.isInspired) {
          onAligned();
          return;
        }
        // Something is missing. They will not try again until they are put down.
        rest.isRefused = true;
        ritual?.onRefused();
      }
    }
    const aim = rest && !rest.isRefused ? attractionAfter(rest.seconds) : 0;
    attraction += (aim - attraction) * approach(still ? Infinity : seconds, aim < attraction ? ATTRACTION_LAG / 3 : ATTRACTION_LAG);
    handful.attract(attraction * attraction);
  };

  const carriedTo = (from: TablePoint, offset: DragOffset): TablePoint => {
    const { unit } = getLayout();
    return { x: from.x + offset.x / unit, y: from.y - offset.y / unit };
  };
  const moveDice = (seconds: number) => {
    if (!hand) {
      handful.putBack(still ? Infinity : seconds, homes());
      return;
    }
    const to = carriedTo(hand.from, hand.offset);
    if (still) handful.carryAtOnce(to, handReach(getLayout()));
    else handful.carry(seconds, to, handReach(getLayout()));
  };
  // A die outside the set only carries its result: keep it hidden until the throw.
  const showNumbers = (visible: boolean) => figures.forEach((figure, index) => {
    figure.setFinish('theme', visible && isStandardDie(dice[index].sides));
  });

  const controls = dice.map((die, index) => {
    const control = createManualDieControl(...controlLabels(t, die), {
      start() {
        hand = { held: index, from: handful.spots[index], offset: { x: 0, y: 0 } };
        handful.grab(index);
        showNumbers(true);
        onGrab();
        invalidate();
      },
      move(offset) {
        if (isOver) return;
        if (hand) hand.offset = offset;
        invalidate();
      },
      reset() {
        if (isOver) return;
        hand = undefined;
        showNumbers(false);
        invalidate();
      },
      throwDie(release) {
        // From the keyboard, the dice were never picked up: they have no pose to leave from.
        const poses = hand && motions?.map(({ rotation, turn }, position): Partial<LaunchPoint> => ({
          rotation, turn, height: figures[position].object.position.z,
        }));
        handful.release(index, carriedTo(hand?.from ?? handful.spots[index], release.offset), handReach(getLayout()));
        const origins = handful.spots.map((spot, position) => ({ ...spot, ...poses?.[position] }));
        const gesture = throwMotion(release, origins, index, getLayout().unit);
        figures.forEach((figure) => figure.setFinish('theme'));
        onGrab();
        onThrow(gesture);
      },
    });
    // The rotating faces show the numbers, so the caption steps aside. A d7 has no face to read.
    if (isStandardDie(die.sides)) control.classList.add('dice-manual-die--numbered');
    ['pointerenter', 'pointerleave', 'focus', 'blur'].forEach((type) => control.addEventListener(type, invalidate));
    return control;
  });

  figures.forEach((figure) => figure.conceal());
  showNumbers(false);
  host.append(...controls);
  controls[0]?.focus({ preventScroll: true });

  return {
    /** Returns whether the dice keep moving on their own. */
    draw(now: number) {
      const { unit, width, height } = getLayout();
      const pulse = still ? 1 : 0.76 + 0.24 * Math.cos((now - createdAt) / 500);
      const elapsed = Math.max(0, now - (lastDrawnAt ?? now)) / 1000;
      const seconds = Math.min(LONGEST_STEP_SECONDS, elapsed);
      lastDrawnAt = Math.max(lastDrawnAt ?? now, now);
      holdStill(Math.min(LONGEST_WAIT_SECONDS, elapsed));
      if (isOver) return true;
      const before = handful.spots;
      moveDice(seconds);
      handful.spots.forEach(({ x, y }, index) => {
        const control = controls[index];
        const motion = motions?.[index];
        figures[index].rest(x, y);
        if (motion) {
          if (hand) motion.hold(seconds, { x: x - before[index].x, y: y - before[index].y });
          else motion.settle(seconds);
          // One over the other, the way it is up there.
          figures[index].carry(motion.lift + (hand && hand.held !== index ? attraction * 2.1 : 0), motion.rotation);
        }
        control.style.left = `${(x + width / 2) * unit}px`;
        control.style.top = `${(height / 2 - y) * unit}px`;
        control.style.setProperty('--dice-control-size', `${unit * 2.2}px`);
        const active = control.matches(':hover') || document.activeElement === control;
        let light = active ? HALO.active : HALO.waiting;
        // The light gathers under the hand as well.
        if (hand) light = hand.held === index ? HALO.active : HALO.following + attraction * 0.45;
        lights[index] += (light - lights[index]) * approach(still ? Infinity : seconds, HALO_LAG);
        halos[index].position.set(x, y, 0);
        halos[index].scale.setScalar(3.3 + attraction * 2);
        halos[index].material.opacity = lights[index] * pulse;
      });
      return !still || rest !== undefined;
    },
    destroy() {
      isOver = true;
      const focused = controls.some((control) => document.activeElement === control);
      controls.forEach((control) => control.remove());
      if (focused) host.focus({ preventScroll: true });
      glow.destroy();
    },
  };
}
