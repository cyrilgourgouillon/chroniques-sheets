import { AdditiveBlending } from 'three';
import type { LaunchPoint, TablePoint, ThrowGesture } from '../model/throwPhysics';
import { approach } from './approach';
import { handReach, type TableLayout } from './diceLayout';
import type { DiceStage } from './diceStage';
import type { DieFigure } from './dieFigure';
import { createGlow } from './glow';
import { createHandful } from './handful';
import { createHeldMotion } from './heldMotion';
import { createManualDieControl, type DragOffset } from './manualDieControl';
import { throwMotion } from './manualThrow';

/** What a finger or a mouse can still aim at when there are many dice, in pixels. */
const LEAST_SIZE = 30;
/** Moved by less, a die is only touched. In pixels. */
const TAKEN_FROM = 7;
/** Under the die that a mouse or the keyboard aims at. Once it is in the hand, there is no doubt left about which one it is. */
const HALO = { size: 2.7, light: 0.5 };
const HALO_LAG = 0.07;
/** After a slow frame, the held dice carry on from where they were. */
const LONGEST_STEP_SECONDS = 0.05;
/** Put down, the dice are back where they were by then. */
const PUTS_BACK_MS = 700;

/** One solid that lies on the table: a die, or a half of one for a d100. */
export interface LooseDie {
  figure: DieFigure;
  /** What touching it does, for who does not see it. */
  label: string;
  /** Those of the same die light up together. */
  place: number;
}

/**
 * Dice that lie on the table and wait for nothing: a touch is told, and a hand that moves takes them all from where they
 * are, to throw them. Unlike `createManualThrow`, it never puts them in order first.
 */
export function createPickUp(dice: readonly LooseDie[], {
  host, stage, isTabbable, getLayout, invalidate, onTouch, onHold, onThrow, onAim,
}: {
  host: HTMLElement;
  stage: DiceStage;
  /** Whether the keyboard stops on each of them. */
  isTabbable: boolean;
  getLayout: () => TableLayout;
  invalidate: () => void;
  onTouch: (place: number) => void;
  /** They leave the table, for nothing else to play with them, or they are put down. */
  onHold: (isHeld: boolean) => void;
  onThrow: (gesture: ThrowGesture) => void;
  onAim?: (isAimed: boolean) => void;
}) {
  const figures = dice.map(({ figure }) => figure);
  const glow = createGlow([255, 255, 255], { core: 0.6, blending: AdditiveBlending });
  const halos = figures.map(() => {
    const halo = glow.add(stage.scene);
    halo.material.opacity = 0;
    return halo;
  });
  /** Where they were when they were taken, and how each of them is played with since. */
  let taken: { homes: TablePoint[]; handful: ReturnType<typeof createHandful>; motions: ReturnType<typeof createHeldMotion>[] } | undefined;
  let hand: { held: number; from: TablePoint; offset: DragOffset } | undefined;
  /** The die that is shown from somewhere else. */
  let pointed: number | undefined;
  let putDownAt = -Infinity;
  let lastDrawnAt: number | undefined;

  const take = (held: number) => {
    onHold(true);
    const homes = figures.map(({ object: { position: { x, y } } }) => ({ x, y }));
    taken = {
      homes,
      handful: createHandful(figures.map(({ girth }) => girth), homes),
      motions: figures.map(({ object }) => createHeldMotion(object.quaternion.clone())),
    };
    taken.handful.grab(held);
    hand = { held, from: homes[held], offset: { x: 0, y: 0 } };
  };
  const carriedTo = (from: TablePoint, offset: DragOffset): TablePoint => {
    const { unit } = getLayout();
    return { x: from.x + offset.x / unit, y: from.y - offset.y / unit };
  };

  const controls = dice.map(({ label, place }, index) => {
    const control = createManualDieControl(label, {
      start: invalidate,
      move(offset) {
        if (!hand && Math.hypot(offset.x, offset.y) >= TAKEN_FROM) take(index);
        if (hand) hand.offset = offset;
        invalidate();
      },
      reset() {
        if (!hand) return;
        hand = undefined;
        putDownAt = performance.now();
        onHold(false);
        invalidate();
      },
      touch() { onTouch(place); },
      throwDie(release) {
        // From the keyboard, nothing was taken.
        if (!hand || !taken) {
          onTouch(place);
          return;
        }
        const { handful, motions } = taken;
        const poses = motions.map(({ rotation, turn }, position): Partial<LaunchPoint> => ({
          rotation: rotation.clone(), turn: turn.clone(), height: figures[position].object.position.z,
        }));
        handful.release(index, carriedTo(hand.from, release.offset), handReach(getLayout()));
        const origins = handful.spots.map((spot, position) => ({ ...spot, ...poses[position] }));
        onThrow(throwMotion(release, origins, index, getLayout().unit));
      },
    });
    control.className = 'dice-loose';
    control.title = label;
    // The two halves of a d100 are thrown together: once is enough for the keyboard.
    if (!isTabbable || dice[index - 1]?.place === place) control.tabIndex = -1;
    ['pointerenter', 'pointerleave', 'focus', 'blur'].forEach((type) => control.addEventListener(type, invalidate));
    // A die may stop under a mouse that nobody moves: this is not aiming at it.
    control.addEventListener('pointermove', ({ pointerType, movementX, movementY }) => { if (pointerType !== 'touch' && (movementX || movementY)) onAim?.(true); });
    control.addEventListener('pointerleave', () => onAim?.(false));
    return control;
  });
  host.append(...controls);

  /** One moment of the dice in the hand, or on their way back. */
  const moveDice = (seconds: number) => {
    if (!taken) return;
    const { handful, homes, motions } = taken;
    const before = handful.spots;
    if (hand) handful.carry(seconds, carriedTo(hand.from, hand.offset), handReach(getLayout()));
    else handful.putBack(seconds, homes);
    handful.spots.forEach(({ x, y }, index) => {
      const motion = motions[index];
      if (hand) motion.hold(seconds, { x: x - before[index].x, y: y - before[index].y });
      else motion.settle(seconds);
      figures[index].rest(x, y);
      figures[index].carry(motion.lift, motion.rotation);
    });
  };

  return {
    /** Nothing else moves the dice any more. */
    get isTaken() { return taken !== undefined; },
    /** Lights a die up without touching it: the mouse is on the same one, in the result. */
    point(place?: number) {
      pointed = place;
      invalidate();
    },
    /** Follows the dice, or leads them once they are taken. Returns whether anything still moves. */
    draw(now: number) {
      const seconds = Math.min(LONGEST_STEP_SECONDS, Math.max(0, now - (lastDrawnAt ?? now)) / 1000);
      lastDrawnAt = now;
      moveDice(seconds);
      const aimed = controls.findIndex((control) => control.matches(':hover, :focus-visible'));
      const lit = dice[aimed]?.place ?? pointed;
      const isLighting = figures.map(({ object: { position, scale } }, index) => {
        const { left, top } = stage.locate(position);
        const size = `${Math.max(LEAST_SIZE, getLayout().unit * 2 * scale.x)}px`;
        Object.assign(controls[index].style, {
          left: `${left}px`, top: `${top}px`, width: size, height: size,
        });
        const light = !hand && dice[index].place === lit ? HALO.light : 0;
        const { material } = halos[index];
        material.opacity += (light - material.opacity) * approach(seconds, HALO_LAG);
        const isDone = Math.abs(light - material.opacity) < 0.01;
        if (isDone) material.opacity = light;
        Object.assign(halos[index], { visible: material.opacity > 0 });
        halos[index].position.set(position.x, position.y, 0);
        halos[index].scale.setScalar(HALO.size * scale.x);
        return !isDone;
      }).includes(true);
      return isLighting || hand !== undefined || now - putDownAt < PUTS_BACK_MS;
    },
    destroy() {
      const isFocused = controls.some((control) => control === document.activeElement);
      controls.forEach((control) => control.remove());
      if (isFocused) host.focus({ preventScroll: true });
      glow.destroy();
    },
  };
}

export type PickUp = ReturnType<typeof createPickUp>;
