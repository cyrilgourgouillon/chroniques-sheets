import { Quaternion, Vector3 } from 'three';
import { conjunctionOf, moonOf, readOmens } from '../model/conjunction';
import { diceSetNamed, pairedOff, type DiceSetId } from '../model/diceSets';
import { tintOf } from '../model/dye';
import { percentileDigits } from '../model/dieMesh';
import {
  simulateThrow, THROW_STEP_MS, type LyingPose, type SimulatedThrow, type ThrowGesture,
} from '../model/throwPhysics';
import {
  ARRIVES, centreOf, FAR_APART, makeRoom,
} from './centre';
import { createConjunction, rehearseConjunction, type Pair } from './conjunction';
import { clamp01, type CriticalEffect, type EffectView } from './criticalEffect';
import { createCriticalFailure } from './criticalFailure';
import { createCriticalSuccess } from './criticalSuccess';
import {
  layoutTable, restingSpots, TABLE_MARGIN, type TableLayout,
} from './diceLayout';
import { createDiceStage } from './diceStage';
import { createDieFigure, type DieFigure, type DieResult } from './dieFigure';
import { createDieMaterials, createGuestMaterials, readDye } from './dieMaterials';
import { createGlow } from './glow';
import type { Company } from './company';
import type { TranslateControl } from './labels';
import type { createManualThrow } from './manualThrow';
import type { createPickUp, PickUp } from './pickUp';
import { createRerollControls } from './rerollControls';
import { slipOut } from './slipOut';
import { setSceneTint } from './tinted';

export interface ThrownDie {
  /** The set that it comes from, when it is not that of the throw. */
  from?: DiceSetId;
  sides: number;
  value: number;
  dropped: boolean;
  /** Its twin is already on the table. */
  isSecond?: boolean;
  /** A d10 that counts the tens, on its own. */
  percentile?: 'tens';
  /** Already on the table, solid by solid: a d100 is two of them. */
  lying?: readonly LyingDie[];
  /** Another one is thrown, and this one stays where it is. */
  isStaying?: boolean;
  /** Where it is in its roll, for it to be thrown again. Without a place, it cannot be. */
  place?: number;
}

/** A solid that another throw finds on the table. */
export interface LyingDie {
  /** As it was last seen. A scene may have been playing with it. */
  seen: LyingPose;
  /** As it lies, once left alone. */
  rest: LyingPose;
  /** The way its numbers are turned. */
  numbering: Quaternion;
  isSecond?: boolean;
}

export interface ThrowOptions {
  hexagonal?: boolean;
  critical: 'reussite' | 'echec' | null;
  reducedMotion: boolean;
  /** The player picks up the dice instead of watching them fall. */
  manual: false | typeof createManualThrow;
  translate?: TranslateControl;
  /** The dice left a hand already: this is how. */
  gesture?: ThrowGesture;
  /** Once they have stopped, the dice can be taken from where they lie, and thrown by hand. */
  pickUp?: typeof createPickUp;
  onThrow?: (gesture: ThrowGesture) => void;
  /** They are in the hand, or back on the table. */
  onHold?: (isHeld: boolean) => void;
  /** For the throws no hand gives, 1 being normal. */
  power: number;
  spin: number;
  size: number;
  set: DiceSetId;
  /** The dice of other sets that come along, already painted. */
  company?: Company;
  /** The die shows its face, thinks better of it and turns over. Called when it has landed again, as the effect begins. */
  onTurnOver?: () => void;
  /** The result is told over the table, on a card: a scene leaves it some room. */
  hasCard?: boolean;
  /** A 1 and a 20 that fall together stop the sky, instead of what either of them does on its own. */
  hasConjunction?: boolean;
  /** The two d20 were held still by night, and the sky is done with them: there is no roll left to read. */
  onRitualEnd?: () => void;
  /** Once they have stopped, each die that has a place can be picked to be thrown again. */
  onReroll?: (place: number) => void;
  /** Whether the mouse is on one of them. */
  onAim?: (isAimed: boolean) => void;
  /** Where the result comes back, when it has already been there. */
  cardSide?: CardSide;
}

/** One solid: a die, or one half of a d100. */
interface Solid extends DieResult, Pick<ThrownDie, 'from' | 'isStaying' | 'place'> {
  lying?: LyingDie;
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
/** A die that is thrown again has the time of its leap to turn its numbers, and those that stay to lie down where they belong. */
const RENUMBERS_MS = 330;
const SETTLES_MS = 260;
/** The space the result card takes at the edge of the view, in pixels. */
const CARD_REACH = { x: 190, y: 250 };
/** How much of it, for a scene that plays in the middle. */
const CARD_HEIGHT = 236;
/** How far above the middle two dice meet, for the card to lie under them. */
const RAISED = 1.5;

export type CardSide = 'top' | 'bottom';

/** A d100 is thrown as a pair of d10. */
const splitPercentile = ({ lying, ...die }: ThrownDie): Solid[] => {
  if (die.sides !== 100) return [{ ...die, lying: lying?.[0] }];
  const [tens, ones] = percentileDigits(die.value);
  return [
    {
      ...die, sides: 10, value: tens, percentile: 'tens', lying: lying?.[0],
    },
    {
      ...die, sides: 10, value: ones, percentile: 'ones', lying: lying?.[1],
    },
  ];
};

const UPWARD = new Vector3(0, 0, 1);
const eased = (share: number) => clamp01(share) ** 2 * (3 - 2 * clamp01(share));

/** Plays one roll whose result is already known: the dice are numbered to land on it. */
export function createDiceThrow(host: HTMLElement, roll: ThrownDie[], {
  critical, reducedMotion, manual, translate, power, spin, size, set, hexagonal = false, company, onTurnOver, hasCard = true, hasConjunction = false, onRitualEnd, onReroll, onAim, cardSide, gesture: thrownBy, pickUp, onThrow, onHold,
}: ThrowOptions) {
  const thrown = roll.flatMap(splitPercentile);
  const pair = hasConjunction && !reducedMotion ? conjunctionOf(thrown) : null;
  const dice = pairedOff(set, thrown, critical && !pair ? moonOf(thrown) : undefined);
  const stage = createDiceStage(host);
  const materials = createDieMaterials(host, set);
  const shadows = createGlow([18, 9, 5], { core: 0.3 });
  const figures = dice.map((die) => createDieFigure(die, (die.from && company?.get(die.from)) ?? materials, shadows.add(stage.scene)));
  stage.scene.add(...figures.map(({ object }) => object));
  stage.canvas.dataset.diceCount = String(dice.length);
  /** Those that are thrown, in the order of the simulation. The others only stay there. */
  const flying = dice.flatMap(({ isStaying }, index) => (isStaying ? [] : [index]));
  const isAgain = dice.some(({ lying }) => lying);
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

  const readLayout = () => layoutTable(host.clientWidth, host.clientHeight, dice.length, size, hexagonal);
  let layout = readLayout();
  let hand: ReturnType<typeof createManualThrow> | undefined;
  let flight: Flight | undefined;
  let landed = false;
  /** Milliseconds of the throw already shown. */
  let clock = 0;
  let lastFrameAt: number | undefined;
  let effect: CriticalEffect | undefined;
  let controls: ReturnType<typeof createRerollControls> | undefined;
  let loose: PickUp | undefined;
  /** Turns the numbers of each die that is thrown again. */
  let renumbered: (ReturnType<DieFigure['renumber']> | undefined)[] = [];
  /** What moves the dice once they have stopped, from a time of the clock: some make room for the one that plays, others slip out from under the result. */
  let asides: { figure: DieFigure; x: number; y: number; since: number }[] = [];
  let side: CardSide = 'bottom';
  let turnOver: ReturnType<DieFigure['turnOver']> | undefined;
  let frame = 0;
  /** The two dice held still have met. */
  let isEntranced = false;
  let announceLanding: (cardSide: CardSide) => void = () => {};

  const launch = (gesture?: ThrowGesture) => {
    const { width, height } = layout;
    const again = isAgain ? {
      from: flying.map((index) => dice[index].lying?.seen),
      around: dice.flatMap(({ sides, lying, isStaying }) => (isStaying && lying ? [{ sides, pose: lying.rest }] : [])),
    } : undefined;
    const simulated = reducedMotion ? { poses: [], landingFaces: [] } : simulateThrow(
      flying.map((index) => dice[index].sides),
      width - 2 * TABLE_MARGIN,
      height - 2 * TABLE_MARGIN,
      gesture ? { gesture, hexagonal } : {
        power, spin, again, hexagonal,
      },
    );
    flying.forEach((index, order) => figures[index].landOn(simulated.landingFaces[order]));
    renumbered = figures.map((figure, index) => {
      const { lying, isStaying } = dice[index];
      if (!lying || reducedMotion) return undefined;
      const turn = figure.renumber(lying.numbering);
      if (!isStaying) return turn;
      turn(0);
      return undefined;
    });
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
    asides = figures.filter((figure) => figure !== kept).map((figure) => ({ figure, since: clock, ...makeRoom(centreOf(view), figure, set === 'eclipse' ? FAR_APART : undefined) }));
    effect = (critical === 'reussite' ? createCriticalSuccess : createCriticalFailure)(stage, kept, view, set);
    stage.canvas.dataset.criticalEffect = critical === 'reussite' ? set : `${set}-failure`;
  };

  const land = () => {
    landed = true;
    figures.forEach((figure, index) => figure.setFinish(dice[index].dropped && !pair?.includes(index) ? 'dropped' : 'theme'));
    // A scene plays in the middle of the view, and the card lies under it.
    side = cardSide ?? (critical && !reducedMotion && !onTurnOver ? 'bottom' : clearSide());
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
    flying.forEach((die, order) => {
      figures[die].follow(poses[index][order], next[order], step - index);
      renumbered[die]?.(eased(clock / RENUMBERS_MS));
    });
    dice.forEach(({ lying, isStaying }, die) => { if (lying && isStaying) figures[die].follow(lying.seen, lying.rest, eased(clock / SETTLES_MS)); });
  };

  /** How each solid lies once nothing plays with it any more, the right way up if a scene has brought it to the middle. */
  const restOf = (index: number): LyingPose => {
    // It has been in a hand since: it lies where it was put.
    if (loose?.isTaken) return { position: figures[index].object.position.toArray(), rotation: figures[index].object.quaternion.clone() };
    const { lying, isStaying } = dice[index];
    const figure = figures[index];
    const { x, y } = figure.object.position;
    const fallen = isStaying ? lying?.rest : flight?.poses.at(-1)?.[flying.indexOf(index)];
    if (!fallen) return { position: figure.object.position.toArray(), rotation: figure.object.quaternion.clone() };
    const hasPlayed = effect !== undefined && figure === kept;
    figure.follow(fallen, fallen, 0);
    const rotation = figure.object.quaternion.clone();
    if (hasPlayed) rotation.premultiply(new Quaternion().setFromAxisAngle(UPWARD, figure.askew()));
    const middle = centreOf(readView());
    return { position: [hasPlayed ? middle.x : x, hasPlayed ? middle.y : y, fallen.position[2]], rotation };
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
    } else if (loose?.isTaken) {
      figures.forEach((figure) => { moving = figure.quiver(now / 1000) || moving; });
      moving = loose.draw(now) || moving;
      stage.render();
      return moving;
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
      asides.forEach(({
        figure, x, y, since: from,
      }) => {
        const share = reducedMotion ? 1 : eased((clock - from) / 1000 / ARRIVES);
        figure.perform({ x: x * share, y: y * share });
        if (share < 1) moving = true;
      });
      if (effect) moving = effect.draw(played / 1000, readView()) || moving;
    }
    // A scene has its own way to shake its die.
    figures.filter((figure) => !effect || figure !== kept).forEach((figure) => { moving = figure.quiver((flight ? clock : now) / 1000) || moving; });
    if (controls) moving = controls.draw(now, layout.unit) || moving;
    if (loose) moving = loose.draw(now) || moving;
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

  /** The dice that have stopped can be picked, one by one. */
  const offerReroll = (onPick: (place: number) => void) => {
    const rollable = figures.flatMap((figure, index) => {
      const { place, sides, percentile } = dice[index];
      if (place === undefined) return [];
      return [{
        figure, place, sides: percentile ? 100 : sides, value: roll.find((die) => die.place === place)?.value ?? 0,
      }];
    });
    if (!translate) return;
    controls = createRerollControls(rollable, {
      t: translate,
      host,
      stage,
      still: reducedMotion,
      invalidate,
      onPick,
      onAim: (isAimed) => onAim?.(isAimed),
    });
  };

  /** The dice that have stopped can all be taken. One that is only touched is thrown again by itself. */
  const offerHand = (offer: typeof createPickUp, t: TranslateControl, onLeave: (gesture: ThrowGesture) => void) => {
    loose = offer(figures.map((figure, index) => {
      const { place = index, sides, percentile } = dice[index];
      return { figure, place, label: t('rerollThisDie', { sides: percentile ? 100 : sides, value: roll.find((die) => die.place === place)?.value ?? 0 }) };
    }), {
      host,
      stage,
      isTabbable: true,
      getLayout: () => layout,
      invalidate,
      onTouch: (place) => onReroll?.(place),
      onAim,
      onThrow: onLeave,
      onHold(isHeld) {
        if (isHeld && !loose?.isTaken) {
          // Whatever was playing with them lets go, and leaves them as they are once left alone.
          const rests = figures.map((_, index) => restOf(index));
          effect?.destroy();
          effect = undefined;
          asides = [];
          figures.forEach((figure, index) => {
            figure.show(true);
            figure.object.scale.setScalar(1);
            figure.squeeze({ x: 1, y: 1, z: 1 });
            figure.setFinish('theme');
            figure.follow(rests[index], rests[index], 0);
          });
        }
        onHold?.(isHeld);
      },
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
      announceLanding = (landedSide) => {
        if (pickUp && translate && onThrow) offerHand(pickUp, translate, onThrow);
        else if (onReroll) offerReroll(onReroll);
        onLand(landedSide);
      };
      // They leave a little later, for nothing to stop them on their way.
      if (rehearsal) await rehearsal.ready();
      if (isOver) return;
      stage.show();
      resize();
      if (manual && translate) {
        hand = manual({
          t: translate,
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
      } else launch(thrownBy);
      if (draw(performance.now())) invalidate();
      observer.observe(host);
    },
    /** The result is there, and covers this much of the page. A die has to show for it to be picked: those under it slip out. */
    uncover({
      left, right, top, bottom,
    }: DOMRect) {
      if (!flight) return;
      const { width, height, unit } = readView();
      const table = host.getBoundingClientRect();
      const [middle, level] = [table.left + width / 2, table.top + height / 2];
      drawFlight(flight);
      const isPlaying = (figure: DieFigure) => effect !== undefined && figure === kept;
      const places = figures.map((figure) => {
        const from = isPlaying(figure) ? centreOf(readView()) : figure.object.position;
        return asides.filter((aside) => aside.figure === figure).reduce(({ x, y }, aside) => ({ x: x + aside.x, y: y + aside.y }), { x: from.x, y: from.y });
      });
      const clear = slipOut(places, {
        left: (left - middle) / unit, right: (right - middle) / unit, low: (level - bottom) / unit, high: (level - top) / unit,
      }, { width: width / unit, height: height / unit });
      const slips = figures.flatMap((figure, index) => {
        const [x, y] = [clear[index].x - places[index].x, clear[index].y - places[index].y];
        return isPlaying(figure) || (!x && !y) ? [] : [{
          figure, x, y, since: clock,
        }];
      });
      asides = [...asides, ...slips];
      invalidate();
    },
    /** Lights up the die at this place in the roll. */
    point: (place?: number) => (loose ?? controls)?.point(place),
    /** What the next throw finds on the table, die by die. */
    readTable(): LyingDie[][] {
      const solids = figures.map(({ object, numbering }, index): LyingDie => {
        const seen: LyingPose = { position: object.position.toArray(), rotation: object.quaternion.clone() };
        const rest = restOf(index);
        // A scene may have made it vanish.
        return {
          seen: object.visible ? seen : rest, rest, numbering: numbering.clone(), isSecond: dice[index].isSecond,
        };
      });
      const owners = roll.flatMap(({ sides }, die) => (sides === 100 ? [die, die] : [die]));
      return roll.map((_, die) => solids.filter((__, solid) => owners[solid] === die));
    },
    destroy() {
      isOver = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      hand?.destroy();
      controls?.destroy();
      loose?.destroy();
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
