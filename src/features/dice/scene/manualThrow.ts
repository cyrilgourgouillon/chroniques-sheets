import { AdditiveBlending } from 'three';
import { t } from '@/shared/i18n';
import { isStandardDie } from '../model/dieMesh';
import {
  MAX_THROW_SPEED, type LaunchPoint, type TablePoint, type ThrowMotion,
} from '../model/throwPhysics';
import { createGlow } from './glow';
import { heldSpots, restingSpots, type TableLayout } from './diceLayout';
import type { DiceStage } from './diceStage';
import type { DieFigure, DieResult } from './dieFigure';
import { createHeldMotion } from './heldMotion';
import { createManualDieControl, type DieRelease } from './manualDieControl';

/** Speeds in die radii per second. The slowest throw still tips the dice over. */
const KEYBOARD_THROW_SPEED = 25;
const MIN_THROW_SPEED = 3;
/** After a slow frame, the held dice carry on from where they were. */
const LONGEST_STEP_SECONDS = 0.05;

function controlLabels({ sides, percentile }: DieResult): [label: string, face: string] {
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
  host, stage, dice, figures, spin, still, getLayout, invalidate, onGrab, onThrow,
}: {
  host: HTMLElement;
  stage: DiceStage;
  dice: DieResult[];
  figures: DieFigure[];
  spin: number;
  /** Reduced motion: neither pulse nor rotation. */
  still: boolean;
  getLayout: () => TableLayout;
  invalidate: () => void;
  onGrab: () => void;
  onThrow: (gesture: ThrowMotion['gesture']) => void;
}) {
  const glow = createGlow([255, 209, 92], { core: 0.45, blending: AdditiveBlending });
  const halos = figures.map(() => {
    const halo = glow.add(stage.scene);
    halo.scale.setScalar(3.3);
    return halo;
  });
  const createdAt = performance.now();
  /** A player who wants no rotation, or no motion at all, keeps the dice flat in the hand. */
  const motions = still || spin <= 0 ? undefined : figures.map(({ flat }) => createHeldMotion(flat, spin));
  let hand: { held: number; offset: TablePoint } | undefined;
  let lastDrawn: { at: number; spots: TablePoint[] } | undefined;

  const spots = () => {
    const layout = getLayout();
    const resting = restingSpots(dice.length, layout);
    if (!hand) return resting;
    const { offset } = hand;
    return heldSpots(resting, hand.held, { x: offset.x / layout.unit, y: -offset.y / layout.unit }, layout);
  };
  // A die outside the set only carries its result: keep it hidden until the throw.
  const showNumbers = (visible: boolean) => figures.forEach((figure, index) => {
    figure.setFinish('theme', visible && isStandardDie(dice[index].sides));
  });

  const controls = dice.map((die, index) => {
    const control = createManualDieControl(...controlLabels(die), {
      start() {
        hand = { held: index, offset: { x: 0, y: 0 } };
        showNumbers(true);
        onGrab();
        invalidate();
      },
      move(offset) {
        if (hand) hand.offset = offset;
        invalidate();
      },
      reset() {
        hand = undefined;
        showNumbers(false);
        invalidate();
      },
      throwDie(release) {
        // From the keyboard, the dice were never picked up: they have no pose to leave from.
        const poses = hand && motions?.map(({ rotation }, position): Partial<LaunchPoint> => ({
          rotation, height: figures[position].object.position.z,
        }));
        hand = { held: index, offset: release.offset };
        const origins = spots().map((spot, position) => ({ ...spot, ...poses?.[position] }));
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
      const places = spots();
      const { at, spots: before } = lastDrawn ?? { at: now, spots: places };
      const seconds = Math.min(LONGEST_STEP_SECONDS, Math.max(0, now - at) / 1000);
      lastDrawn = { at: Math.max(at, now), spots: places };
      places.forEach(({ x, y }, index) => {
        const control = controls[index];
        const motion = motions?.[index];
        figures[index].rest(x, y);
        if (motion) {
          if (hand) motion.hold(seconds, { x: x - before[index].x, y: y - before[index].y });
          else motion.settle(seconds);
          figures[index].carry(motion.lift, motion.rotation);
        }
        control.style.left = `${(x + width / 2) * unit}px`;
        control.style.top = `${(height / 2 - y) * unit}px`;
        control.style.setProperty('--dice-control-size', `${unit * 2.2}px`);
        const active = control.matches(':hover') || document.activeElement === control || hand?.held === index;
        halos[index].position.set(x, y, 0);
        halos[index].material.opacity = (active ? 0.95 : 0.5) * pulse;
      });
      return !still;
    },
    destroy() {
      const focused = controls.some((control) => document.activeElement === control);
      controls.forEach((control) => control.remove());
      if (focused) host.focus({ preventScroll: true });
      glow.destroy();
    },
  };
}
