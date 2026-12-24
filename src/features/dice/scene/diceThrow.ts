import { conjunctionOf, moonOf, readOmens } from '../model/conjunction';
import { diceSetNamed, pairedOff, type DiceSetId } from '../model/diceSets';
import { tintOf } from '../model/dye';
import { percentileDigits } from '../model/dieMesh';
import {
  simulateThrow, THROW_STEP_MS, type SimulatedThrow, type ThrowMotion,
} from '../model/throwPhysics';
import { centreOf, FAR_APART, makeRoom } from './centre';
import { createConjunction, rehearseConjunction, type Pair } from './conjunction';
import type { CriticalEffect, EffectView } from './criticalEffect';
import { createCriticalFailure } from './criticalFailure';
import { createCriticalSuccess } from './criticalSuccess';
import {
  layoutTable, restingSpots, TABLE_MARGIN, type TableLayout,
} from './diceLayout';
import { createDiceStage } from './diceStage';
import { createDieFigure, type DieFigure, type DieResult } from './dieFigure';
import { createDieMaterials, createGuestMaterials, readDye } from './dieMaterials';
import { DISASTERS } from './disasters';
import { createGlow } from './glow';
import { createManualThrow } from './manualThrow';
import { setSceneTint } from './tinted';

export interface ThrownDie {
  sides: number;
  value: number;
  dropped: boolean;
  /** Its twin is already on the table. */
  isSecond?: boolean;
  /** A d10 that counts the tens, on its own. */
  percentile?: 'tens';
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
  /** The die shows its face, thinks better of it and turns over. Called when it has landed again, as the effect begins. */
  onTurnOver?: () => void;
  /** The result is told over the table, on a card: a scene leaves it some room. */
  hasCard?: boolean;
  /** A 1 and a 20 that fall together stop the sky, instead of what either of them does on its own. */
  hasConjunction?: boolean;
  /** The two d20 were held still by night, and the sky is done with them: there is no roll left to read. */
  onRitualEnd?: () => void;
}

interface Flight extends SimulatedThrow {
  layout: TableLayout;
  duration: number;
}

const LONGEST_FRAME_MS = 100;
/** A die that changes its mind: long enough to be believed, then it shivers, then it hops. */
const BELIEVED_MS = 750;
const SHIVERS_MS = 450;
const HOPS_MS = 620;
/** The space the result card takes at the edge of the view, in pixels. */
const CARD_REACH = { x: 190, y: 250 };
/** How much of it, for a scene that plays in the middle. */
const CARD_HEIGHT = 236;
/** How far above the middle two dice meet, for the card to lie under them. */
const RAISED = 1.5;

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
  critical, reducedMotion, manual, power, spin, size, set, onTurnOver, hasCard = true, hasConjunction = false, onRitualEnd,
}: ThrowOptions) {
  const thrown = roll.flatMap(splitPercentile);
  const pair = hasConjunction && !reducedMotion ? conjunctionOf(thrown) : null;
  const dice = pairedOff(set, thrown, critical && !pair ? moonOf(thrown) : undefined);
  const stage = createDiceStage(host);
  const materials = createDieMaterials(host, set);
  const shadows = createGlow([18, 9, 5], { core: 0.3 });
  const figures = dice.map((die) => createDieFigure(die, materials, shadows.add(stage.scene)));
  stage.scene.add(...figures.map(({ object }) => object));
  stage.canvas.dataset.diceCount = String(dice.length);
  const kept = figures[dice.findIndex(({ dropped }) => !dropped)];
  /** What the two dice turn into. Made before the throw: there is no time once it has landed. */
  let guests: { materials?: ReturnType<typeof createGuestMaterials>; forms: Pair; land: (faces: number[]) => void } | undefined;
  /** The first of these places is for the sun, and the second one, in front of it, for the moon: the one that counts. */
  const invite = (places: readonly [number, number]) => {
    const isOwn = diceSetNamed(set).second !== undefined;
    // They are what they have to be already.
    if (isOwn && dice[places[1]].isSecond) return;
    const others = isOwn ? materials : createGuestMaterials(host, 'eclipse');
    const forms = places.map((place, index) => createDieFigure({ ...dice[place], isSecond: index === 1 }, others, shadows.add(stage.scene))) as [DieFigure, DieFigure];
    forms.forEach((form) => {
      stage.scene.add(form.object);
      form.show(false);
    });
    guests = { materials: isOwn ? undefined : others, forms, land: (faces) => forms.forEach((form, index) => form.landOn(faces[places[index]])) };
  };
  /** Two d20 that may be held still, by night: they have to be ready as well, for as long as that lasts. */
  const mayCall = manual && !reducedMotion && readOmens().ritual !== null && dice.length === 2 && dice.every(({ sides }) => sides === 20);
  if (pair) invite(pair);
  else if (mayCall) invite([0, 1]);
  const mayMeet = pair !== null || mayCall;
  const rehearsal = mayMeet ? rehearseConjunction(stage, guests?.forms[1] ?? figures[pair?.[1] ?? figures.length - 1], guests?.forms) : undefined;

  const readLayout = () => layoutTable(host.clientWidth, host.clientHeight, dice.length, size);
  let layout = readLayout();
  let hand: ReturnType<typeof createManualThrow> | undefined;
  let flight: Flight | undefined;
  let landed = false;
  /** Milliseconds of the throw already shown. */
  let clock = 0;
  let lastFrameAt: number | undefined;
  let effect: CriticalEffect | undefined;
  /** The dice that do not play in the scene, and how they make room for the one that does. */
  let bystanders: { figure: DieFigure; asideAt: ReturnType<typeof makeRoom> }[] = [];
  let side: CardSide = 'bottom';
  let turnOver: ReturnType<DieFigure['turnOver']> | undefined;
  let frame = 0;
  /** The two dice held still have met. */
  let isEntranced = false;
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
    guests?.land(simulated.landingFaces);
    flight = {
      ...simulated, layout, duration: Math.max(0, simulated.poses.length - 1) * THROW_STEP_MS,
    };
    clock = 0;
    lastFrameAt = undefined;
  };

  const readView = (): EffectView => ({
    width: host.clientWidth, height: host.clientHeight, unit: layout.unit, card: hasCard ? CARD_HEIGHT * (side === 'top' ? -1 : 1) : 0,
  });

  /** The result card leaves the dice it would hide in view. */
  const clearSide = (): CardSide => {
    if (pair) return 'bottom';
    const { height, unit } = readView();
    const countHidden = (direction: 1 | -1) => figures.filter(({ object: { position } }, index) => (
      !dice[index].dropped
      && Math.abs(position.x) * unit < CARD_REACH.x
      && position.y * unit * direction > height / 2 - CARD_REACH.y
    )).length;
    const [below, above] = [countHidden(-1), countHidden(1)];
    return below > above ? 'top' : 'bottom';
  };

  const startEffect = () => {
    // A jelly is of the flavour of its die, and paints itself.
    setSceneTint(pair ? null : tintOf(set, readDye(host, set)), set === 'jelly');
    if (pair) {
      effect = createConjunction(stage, [figures[pair[0]], figures[pair[1]]], { forms: guests?.forms, high: hasCard ? RAISED : 0 });
      stage.canvas.dataset.criticalEffect = 'conjunction';
      return;
    }
    if (!critical || reducedMotion) return;
    const view = readView();
    bystanders = figures.filter((figure) => figure !== kept).map((figure) => ({ figure, asideAt: makeRoom(centreOf(view), figure, set === 'eclipse' ? FAR_APART : undefined) }));
    effect = (critical === 'reussite' ? createCriticalSuccess : createCriticalFailure)(stage, kept, view, set);
    const failure = set in DISASTERS ? `${set}-failure` : 'rain';
    stage.canvas.dataset.criticalEffect = critical === 'reussite' ? set : failure;
  };

  const land = () => {
    landed = true;
    figures.forEach((figure, index) => figure.setFinish(dice[index].dropped && !pair?.includes(index) ? 'dropped' : 'theme'));
    // A scene plays in the middle of the view, and the card lies under it.
    side = critical && !reducedMotion && !onTurnOver ? 'bottom' : clearSide();
    if (!onTurnOver) startEffect();
    announceLanding(side);
  };

  /** From the first landing to the second one, given in milliseconds. Returns what is left before the effect, 0 once it plays. */
  const changeMind = (since: number) => {
    turnOver ??= kept.turnOver();
    const shivers = Math.max(0, since - BELIEVED_MS) / SHIVERS_MS;
    if (shivers < 1) kept.perform({ x: Math.sin(since * 0.09) * 0.05 * shivers, turn: Math.sin(since * 0.07) * 0.07 * shivers });
    else turnOver(Math.min(1, (since - BELIEVED_MS - SHIVERS_MS) / HOPS_MS));
    const left = Math.max(0, BELIEVED_MS + SHIVERS_MS + HOPS_MS - since);
    if (!left && !effect) {
      startEffect();
      onTurnOver?.();
    }
    return left;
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

  /** The dice never leave the hand: the sky takes them from there. */
  const entrance = () => {
    hand?.destroy();
    hand = undefined;
    if (reducedMotion) {
      readOmens().ritual?.onOver();
      onRitualEnd?.();
      return;
    }
    figures.forEach((figure) => figure.setFinish('theme'));
    setSceneTint(null);
    guests?.forms.forEach((form, index) => form.takeAfter(figures[index]));
    // Nothing was rolled: each of them shows the best that it has.
    effect = createConjunction(stage, [figures[0], figures[1]], { forms: guests?.forms, shown: 20 });
    stage.canvas.dataset.criticalEffect = 'conjunction';
    clock = 0;
    lastFrameAt = undefined;
    isEntranced = true;
  };

  /** Draws the scene at a given time. Returns whether another frame will differ. */
  const draw = (now: number) => {
    let moving = false;
    if (isEntranced) {
      advanceClock(now);
      moving = effect?.draw(clock / 1000, readView()) ?? false;
      if (!moving) {
        readOmens().ritual?.onOver();
        onRitualEnd?.();
      }
    } else if (flight) {
      advanceClock(now);
      drawFlight(flight);
      moving = clock < flight.duration;
      if (!moving && !landed) land();
    } else if (hand) moving = hand.draw(now);
    if (flight && landed) {
      const since = clock - flight.duration;
      if (onTurnOver) moving = changeMind(since) > 0;
      const played = since - (onTurnOver ? BELIEVED_MS + SHIVERS_MS + HOPS_MS : 0);
      if (effect) {
        bystanders.forEach(({ figure, asideAt }) => figure.perform(asideAt(played / 1000)));
        moving = effect.draw(played / 1000, readView()) || moving;
      }
    }
    // A scene has its own way to shake its die.
    figures.filter((figure) => !effect || figure !== kept).forEach((figure) => { moving = figure.quiver((flight ? clock : now) / 1000) || moving; });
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
  let isOver = false;
  const observer = new ResizeObserver(() => {
    resize();
    // The canvas is cleared when it is resized: draw before the browser paints it.
    draw(performance.now());
  });

  return {
    async play(onLand: (cardSide: CardSide) => void, onGrab: () => void) {
      announceLanding = onLand;
      // They leave a little later, for nothing to stop them on their way.
      if (rehearsal) await rehearsal.ready();
      if (isOver) return;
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
          onAligned() {
            readOmens().ritual?.onAligned();
            entrance();
          },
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
      isOver = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      hand?.destroy();
      effect?.destroy();
      rehearsal?.destroy();
      figures.forEach((figure) => figure.destroy());
      guests?.forms.forEach((form) => form.destroy());
      shadows.destroy();
      guests?.materials?.destroy();
      materials.destroy();
      stage.destroy();
    },
  };
}
