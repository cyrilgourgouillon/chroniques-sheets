import type { DiceSetId } from '../model/diceSets';
import { percentileDigits } from '../model/dieMesh';
import {
  simulateThrow, THROW_STEP_MS, type SimulatedThrow, type ThrowMotion,
} from '../model/throwPhysics';
import type { CriticalEffect } from './criticalEffect';
import { createCriticalFailure } from './criticalFailure';
import { createCriticalSuccess } from './criticalSuccess';
import {
  layoutTable, restingSpots, TABLE_MARGIN, type TableLayout,
} from './diceLayout';
import { createDiceStage } from './diceStage';
import { createDieFigure, type DieResult } from './dieFigure';
import { createDieMaterials } from './dieMaterials';
import { createGlow } from './glow';
import { createManualThrow } from './manualThrow';

export interface ThrownDie {
  sides: number;
  value: number;
  dropped: boolean;
}

export interface ThrowOptions {
  critical: 'reussite' | 'echec' | null;
  reducedMotion: boolean;
  /** The player picks up the dice instead of watching them fall. */
  manual: boolean;
  /** For the throws no hand gives, 1 being normal. */
  power: number;
  spin: number;
  size: number;
  set: DiceSetId;
}

interface Flight extends SimulatedThrow {
  layout: TableLayout;
  duration: number;
}

const LONGEST_FRAME_MS = 100;
/** The space the result card takes at the edge of the view, in pixels. */
const CARD_REACH = { x: 190, y: 250 };

export type CardSide = 'top' | 'bottom';

/** A d100 is thrown as a pair of d10. */
const splitPercentile = (die: ThrownDie): DieResult[] => {
  if (die.sides !== 100) return [die];
  const [tens, ones] = percentileDigits(die.value);
  return [
    {
      ...die, sides: 10, value: tens, percentile: 'tens',
    },
    {
      ...die, sides: 10, value: ones, percentile: 'ones',
    },
  ];
};

/** Plays one roll whose result is already known: the dice are numbered to land on it. */
export function createDiceThrow(host: HTMLElement, roll: ThrownDie[], {
  critical, reducedMotion, manual, power, spin, size, set,
}: ThrowOptions) {
  const dice = roll.flatMap(splitPercentile);
  const stage = createDiceStage(host);
  const materials = createDieMaterials(host, set);
  const shadows = createGlow([18, 9, 5], { core: 0.3 });
  const figures = dice.map((die) => createDieFigure(die, materials, shadows.add(stage.scene)));
  stage.scene.add(...figures.map(({ object }) => object));
  stage.canvas.dataset.diceCount = String(dice.length);
  const kept = figures[dice.findIndex(({ dropped }) => !dropped)];

  const readLayout = () => layoutTable(host.clientWidth, host.clientHeight, dice.length, size);
  let layout = readLayout();
  let hand: ReturnType<typeof createManualThrow> | undefined;
  let flight: Flight | undefined;
  let landed = false;
  /** Milliseconds of the throw already shown. */
  let clock = 0;
  let lastFrameAt: number | undefined;
  let effect: CriticalEffect | undefined;
  let frame = 0;
  let announceLanding: (cardSide: CardSide) => void = () => {};

  const launch = (gesture?: ThrowMotion['gesture']) => {
    const { width, height } = layout;
    const simulated = reducedMotion ? { poses: [], landingFaces: [] } : simulateThrow(
      dice.map(({ sides }) => sides),
      width - 2 * TABLE_MARGIN,
      height - 2 * TABLE_MARGIN,
      gesture ? { gesture } : { power, spin },
    );
    figures.forEach((figure, index) => figure.landOn(simulated.landingFaces[index]));
    flight = {
      ...simulated, layout, duration: Math.max(0, simulated.poses.length - 1) * THROW_STEP_MS,
    };
    clock = 0;
    lastFrameAt = undefined;
  };

  const readView = () => ({ width: host.clientWidth, height: host.clientHeight, unit: layout.unit });

  /** The result card leaves the dice it would hide in view. */
  const clearSide = (): CardSide => {
    const { height, unit } = readView();
    const countHidden = (direction: 1 | -1) => figures.filter(({ object: { position } }, index) => (
      !dice[index].dropped
      && Math.abs(position.x) * unit < CARD_REACH.x
      && position.y * unit * direction > height / 2 - CARD_REACH.y
    )).length;
    const [below, above] = [countHidden(-1), countHidden(1)];
    // The die celebrates its 20 all around it: the card takes the other half of the view.
    if (effect && critical === 'reussite' && below === above) return kept.object.position.y < 0 ? 'top' : 'bottom';
    return below > above ? 'top' : 'bottom';
  };

  const land = () => {
    landed = true;
    figures.forEach((figure, index) => figure.setFinish(dice[index].dropped ? 'dropped' : 'theme'));
    if (critical && !reducedMotion) {
      effect = critical === 'reussite' ? createCriticalSuccess(stage, kept, set) : createCriticalFailure(stage, kept, readView());
      stage.canvas.dataset.criticalEffect = critical === 'reussite' ? set : 'rain';
    }
    announceLanding(clearSide());
  };

  /** A slow frame, such as the first one, slows the throw down instead of skipping part of it. */
  const advanceClock = (now: number) => {
    // The timestamp of an animation frame can predate the drawing that came just before it.
    if (lastFrameAt !== undefined) clock += Math.min(LONGEST_FRAME_MS, Math.max(0, now - lastFrameAt));
    lastFrameAt = now;
  };

  const drawFlight = ({ poses, duration }: Flight) => {
    if (!poses.length) {
      restingSpots(dice.length, layout).forEach(({ x, y }, index) => figures[index].rest(x, y));
      return;
    }
    const step = Math.min(duration, clock) / THROW_STEP_MS;
    const index = Math.min(poses.length - 1, Math.floor(step));
    const next = poses[Math.min(poses.length - 1, index + 1)];
    figures.forEach((figure, die) => figure.follow(poses[index][die], next[die], step - index));
  };

  /** Draws the scene at a given time. Returns whether another frame will differ. */
  const draw = (now: number) => {
    let moving = false;
    if (flight) {
      advanceClock(now);
      drawFlight(flight);
      moving = clock < flight.duration;
      if (!moving && !landed) land();
    } else if (hand) moving = hand.draw(now);
    if (effect && flight) moving = effect.draw((clock - flight.duration) / 1000, readView()) || moving;
    stage.render();
    return moving;
  };

  const invalidate = () => {
    if (frame) return;
    frame = requestAnimationFrame((now) => {
      frame = 0;
      if (draw(now)) invalidate();
    });
  };

  const resize = () => {
    layout = readLayout();
    if (flight?.poses.length) {
      // Dice in the air keep their table: zoom so that all of it stays visible.
      const { width, height } = flight.layout;
      layout = { ...flight.layout, unit: Math.min(layout.unit, host.clientWidth / width, host.clientHeight / height) };
    }
    stage.resize(layout.unit);
  };
  const observer = new ResizeObserver(() => {
    resize();
    // The canvas is cleared when it is resized: draw before the browser paints it.
    draw(performance.now());
  });

  return {
    play(onLand: (cardSide: CardSide) => void, onGrab: () => void) {
      announceLanding = onLand;
      stage.show();
      resize();
      if (manual) {
        hand = createManualThrow({
          host,
          stage,
          dice,
          figures,
          still: reducedMotion,
          getLayout: () => layout,
          invalidate,
          onGrab,
          onThrow(gesture) {
            launch(gesture);
            hand?.destroy();
            hand = undefined;
            invalidate();
          },
        });
      } else launch();
      if (draw(performance.now())) invalidate();
      observer.observe(host);
    },
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      hand?.destroy();
      effect?.destroy();
      figures.forEach((figure) => figure.destroy());
      shadows.destroy();
      materials.destroy();
      stage.destroy();
    },
  };
}
