import { AdditiveBlending } from 'three';
import type { TranslateControl } from './labels';
import { approach } from './approach';
import type { DiceStage } from './diceStage';
import type { DieFigure } from './dieFigure';
import { createGlow } from './glow';

/** What a finger or a mouse can still aim at when there are many dice, in pixels. */
const LEAST_SIZE = 30;
const HALO = { size: 2.8, light: 0.85 };
const HALO_LAG = 0.07;
/** After a pause, the light goes on from where it was. */
const LONGEST_STEP_SECONDS = 0.03;

/** One solid of the scene, and the die of the roll that it is, or a half of it for a d100. */
export interface RollableDie {
  figure: DieFigure;
  /** Where it is in the roll. */
  place: number;
  sides: number;
  value: number;
}

/** Once the dice have stopped, each of them is a button that throws it again. A white halo under it says so. */
export function createRerollControls(dice: readonly RollableDie[], {
  t, host, stage, still, invalidate, onPick, onAim,
}: {
  t: TranslateControl;
  host: HTMLElement;
  stage: DiceStage;
  /** Reduced motion: the halo is there or not. */
  still: boolean;
  invalidate: () => void;
  onPick: (place: number) => void;
  /** The mouse is on a die, or leaves it: the result had better not go away meanwhile. */
  onAim: (isAimed: boolean) => void;
}) {
  const glow = createGlow([255, 255, 255], { core: 0.6, blending: AdditiveBlending });
  let lastDrawnAt: number | undefined;
  /** The die that is shown from somewhere else. */
  let pointed: number | undefined;

  const controls = dice.map(({
    figure, place, sides, value,
  }, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dice-again';
    button.title = t('rerollThisDie', { sides, value });
    button.setAttribute('aria-label', button.title);
    // The two halves of a d100 are thrown together: once is enough for the keyboard.
    if (dice[index - 1]?.place === place) button.tabIndex = -1;
    ['pointerenter', 'pointerleave', 'focus', 'blur'].forEach((type) => button.addEventListener(type, invalidate));
    // A die may stop under a mouse that nobody moves: this is not aiming at it.
    button.addEventListener('pointermove', ({ pointerType, movementX, movementY }) => { if (pointerType !== 'touch' && (movementX || movementY)) onAim(true); });
    button.addEventListener('pointerleave', () => onAim(false));
    button.addEventListener('click', () => onPick(place));
    const halo = glow.add(stage.scene);
    halo.material.opacity = 0;
    return {
      figure, place, button, halo,
    };
  });
  host.append(...controls.map(({ button }) => button));

  return {
    /** Lights a die up without touching it: the mouse is on the same one, in the result. */
    point(place?: number) {
      pointed = place;
      invalidate();
    },
    /** Follows the dice, which a scene may move. Returns whether a halo is still lighting up, or going out. */
    draw(now: number, unit: number) {
      const seconds = Math.min(LONGEST_STEP_SECONDS, Math.max(0, now - (lastDrawnAt ?? now)) / 1000);
      lastDrawnAt = now;
      const lit = controls.find(({ button }) => button.matches(':hover, :focus-visible'))?.place ?? pointed;
      return controls.map(({
        figure: { object: { position, scale } }, place, button, halo,
      }) => {
        const { left, top } = stage.locate(position);
        const size = `${Math.max(LEAST_SIZE, unit * 2 * scale.x)}px`;
        Object.assign(button.style, {
          left: `${left}px`, top: `${top}px`, width: size, height: size,
        });
        const { material } = halo;
        const aim = place === lit ? HALO.light : 0;
        material.opacity += (aim - material.opacity) * approach(still ? Infinity : seconds, HALO_LAG);
        const isDone = Math.abs(aim - material.opacity) < 0.01;
        if (isDone) material.opacity = aim;
        Object.assign(halo, { visible: material.opacity > 0 });
        halo.position.set(position.x, position.y, 0);
        halo.scale.setScalar(HALO.size * scale.x);
        return !isDone;
      }).includes(true);
    },
    destroy() {
      const isFocused = controls.some(({ button }) => button === document.activeElement);
      controls.forEach(({ button }) => button.remove());
      // A window open around the dice keeps the keyboard.
      if (isFocused) host.focus({ preventScroll: true });
      glow.destroy();
    },
  };
}
