import {
  useCallback, useEffect, useRef, type RefObject,
} from 'react';
import {
  diceOf, freshCritical, thrownDice, type Roll,
} from '@chroniques/dice-core';
import { diceSetNamed } from '@chroniques/dice-3d';
import type {
  CardSide, LyingDie, ThrowGesture, ThrowOptions, ThrownDie,
} from '@chroniques/dice-3d/interactive';

type SceneModule = typeof import('@chroniques/dice-3d/interactive');
type Animation = ReturnType<SceneModule['createDiceThrow']>;

/** What is on the table, for the next throw to go on from there. */
export interface DiceTable {
  dice: readonly ThrownDie[];
  lying: LyingDie[][];
  cardSide?: CardSide;
}

const D20 = 20;
/** Once it is there, a die is thrown again at once: the table is never empty in between. */
let loaded: SceneModule | undefined;

/** Brings the code of the throw ahead of time, for the first one to start at once as well. */
export const loadThrow = () => import('@chroniques/dice-3d/interactive').then((module) => {
  loaded = module;
  return module;
});

/** The dice of a new throw. The one that joins a first d20 is the second of the two, where they are not alike. */
function freshDice(roll: Roll, set: ThrowOptions['set']): ThrownDie[] {
  const isSecond = roll.completes && diceSetNamed(set).second ? true : undefined;
  const all = diceOf(roll);
  return thrownDice(roll).map((die, index) => ({ ...die, place: all.indexOf(die), ...(isSecond && !index ? { isSecond } : {}) }));
}

/** The same table, where one die is thrown again. What was dealt by an attack that misses in the end lies there until everybody knows. */
function diceAgain(roll: Roll, { dice: before, lying }: DiceTable): ThrownDie[] {
  const { place: again, from = [] } = roll.completes?.again ?? {};
  const onTable = (was: number | undefined) => before.findIndex(({ place }) => place !== undefined && place === was);
  const isAlone = before.filter(({ sides }) => sides === D20).length % 2 === 1;
  const next = diceOf(roll).flatMap((die, place): ThrownDie[] => {
    const was = from[place];
    if (was === undefined) return [{ ...die, place }];
    const index = onTable(was);
    // The first d20 of an advantage remembered too late has left the table: it comes back from above.
    if (index < 0) return was === again ? [{ ...die, place }] : [];
    return [{
      ...die, place, lying: lying[index], isStaying: was !== again, isSecond: isAlone && lying[index][0].isSecond,
    }];
  });
  const leaving = before.flatMap(({ place, ...die }, index) => (
    place === undefined || from.includes(place) ? [] : [{
      ...die, dropped: true, lying: lying[index], isStaying: true,
    }]
  ));
  return [...next, ...leaving];
}

/** The same dice as those that lie there leave from where they are. The others come from above. */
function fromTable(dice: ThrownDie[], { dice: before, lying }: DiceTable): ThrownDie[] {
  const free = before.map((_, index) => index);
  return dice.map((die) => {
    const at = free.findIndex((index) => before[index].sides === die.sides && lying[index].length > 0);
    return at < 0 ? die : { ...die, lying: lying[free.splice(at, 1)[0]] };
  });
}

/**
 * Throws the dice of a roll in `scene`. Without animation, or without WebGL, the roll lands at once on its textual result.
 * Gives back what tells the dice where the result lies, for it to hide none of them, and which one is shown there.
 *
 * With a `table`, the dice never leave it: each throw goes on from what lies there, whoever put it down, and `onThrow`
 * tells that a hand has taken them all to throw them. The host answers with the next roll, and with the `gesture`.
 */
export function useThrowAnimation(scene: RefObject<HTMLElement | null>, roll: Roll, {
  active, isAnimated, effects, reducedMotion, manual, translate, power, spin, size, set, hexagonal, hasCard, hasConjunction, onLand, onGrab, onRitualEnd, onReroll, onAim, table: shared, gesture, onThrow, onHold,
}: Omit<ThrowOptions, 'manual' | 'translate' | 'critical' | 'onTurnOver' | 'cardSide' | 'pickUp'> & { table?: RefObject<DiceTable | null>; gesture?: ThrowGesture; manual: boolean; translate: NonNullable<ThrowOptions['translate']>; active: boolean; isAnimated: boolean; effects: boolean; onLand: (cardSide: CardSide) => void; onGrab: () => void }) {
  const own = useRef<DiceTable | null>(null);
  const table = shared ?? own;
  const running = useRef<Animation | null>(null);
  useEffect(() => {
    if (active && !isAnimated) onLand('bottom');
    const host = scene.current;
    if (!active || !isAnimated || !host) return undefined;
    let cancelled = false;
    let animation: Animation | undefined;
    const before = roll.completes?.again ? table.current : null;
    const lies = shared?.current;
    const fresh = before ? [] : freshDice(roll, set);
    const dice = before ? diceAgain(roll, before) : (lies && fromTable(fresh, lies)) ?? fresh;
    let side = before?.cardSide;
    const land = (cardSide: CardSide) => {
      if (cancelled) return;
      side = cardSide;
      onLand(cardSide);
    };
    const start = async ({ createDiceThrow, createManualThrow, createPickUp }: SceneModule) => {
      if (cancelled) return;
      animation = createDiceThrow(host, dice, {
        critical: effects ? freshCritical(roll) : null, reducedMotion, manual: manual && createManualThrow, translate, power, spin, size, set, hexagonal, hasCard, hasConjunction, onRitualEnd, onReroll, onAim, cardSide: before?.cardSide, gesture, pickUp: shared && createPickUp, onThrow, onHold,
      });
      running.current = animation;
      await animation.play(land, onGrab);
    };

    (loaded ? start(loaded) : loadThrow().then(start)).catch((error: unknown) => {
      console.error('The dice could not be drawn.', error);
      land('bottom');
    });

    return () => {
      cancelled = true;
      table.current = animation ? { dice, lying: animation.readTable(), cardSide: side } : null;
      running.current = null;
      animation?.destroy();
    };
  }, [scene, roll, table, shared, gesture, onThrow, onHold, active, isAnimated, effects, reducedMotion, manual, translate, power, spin, size, set, hexagonal, hasCard, hasConjunction, onLand, onGrab, onRitualEnd, onReroll, onAim]);

  const uncover = useCallback((card: Element) => running.current?.uncover(card.getBoundingClientRect()), []);
  const point = useCallback((place?: number) => running.current?.point(place), []);
  return { uncover, point };
}
