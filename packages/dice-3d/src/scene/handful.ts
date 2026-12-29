import type { TablePoint } from '../model/throwPhysics';
import { approach } from './approach';

type Range = [min: number, max: number];

/** Distances in die radii, durations in seconds, angles in radians. */
const GATHER_LAG = 0.1;
const FASTEST_GATHER = 46;
/** Speed at which gathered dice lean on one another: any faster, and a large handful trembles. */
const CLING = 4;
/** Share of the hand that dice side by side can fill. */
const PACKING = 0.9;
/** Dice are snatched up one after the other, from the closest to the farthest. */
const PICKUP_SPAN = 0.16;
/** Time a die takes to change course: the bunch gives a little when the hand jerks. */
const FOLLOW_LAG = 0.06;
/** Share of the gesture the hand passes on. The rest is made up by catching up. */
const CARRIED_SHARE = 0.75;
const RETURN_LAG = 0.085;
/** Dice go home along a curve: two of them trading places go around each other. */
const RETURN_CURVE = 0.3;
/** The fingers stir the dice around the held one, one way then the other. */
const STIR: Range = [0.35, 1.2];
const STIR_WHIM: Range = [0.7, 2];
const STIR_LAG = 0.35;
const CONTACT_PASSES = 6;
/** Without animation, the dice are drawn once they are all in the hand. */
const GATHERED_STEPS = 45;
const GATHERED_STEP_SECONDS = 1 / 60;

/** How far from the middle of the table a die can be carried. */
export type Reach = TablePoint & { slope?: number };

interface HandfulDie extends TablePoint {
  velocityX: number;
  velocityY: number;
  /** Seconds before the hand gets to it. */
  pickedIn: number;
}

const NO_EDGE: Reach = { x: Infinity, y: Infinity };

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

/**
 * Several dice in one hand. The held one stays under the pointer, and the others bunch up around
 * it: they are drawn to it, push one another aside and pile up along the edges of the table.
 */
export function createHandful(
  /** Room each die takes among the others: the distance from its center to its neighbors. */
  girths: number[],
  places: TablePoint[],
  { stir = 1, random = Math.random }: { stir?: number; random?: () => number } = {},
) {
  const between = ([min, max]: Range) => min + (max - min) * random();
  const dice = places.map(({ x, y }): HandfulDie => ({
    x, y, velocityX: 0, velocityY: 0, pickedIn: 0,
  }));
  /** Distance from the held die within which the others are in the hand. */
  const grasp = Math.sqrt(girths.reduce((sum, girth) => sum + girth ** 2, 0) / PACKING) - Math.min(...girths);
  let held: number | undefined;
  let turning = 0;
  let turn = 0;
  let nextWhimIn = 0;
  /** From 0 to 1: how far the dice give way to each other, until they are one over the other. */
  let closeness = 0;

  const place = (index: number, x: number, y: number) => {
    dice[index].x = x;
    dice[index].y = y;
  };

  const placeWithin = (index: number, target: TablePoint, reach: Reach) => {
    const y = clamp(target.y, reach.y);
    const limit = reach.x - (reach.slope ?? 0) * Math.abs(y);
    place(index, clamp(target.x, Math.max(0, limit)), y);
  };

  /** The way from one die to another. Two dice squeezed into the same corner part toward the middle. */
  const wayTo = (one: TablePoint, other: TablePoint, distance: number) => {
    if (distance > 0.001) return [(other.x - one.x) / distance, (other.y - one.y) / distance];
    const toMiddle = Math.hypot(one.x, one.y);
    return toMiddle > 0 ? [-one.x / toMiddle, -one.y / toMiddle] : [1, 0];
  };

  /** Dice touch without overlapping. The held one gives way to nothing but the edges. */
  const separate = (reach: Reach) => {
    let touching = true;
    for (let pass = 0; touching && pass < CONTACT_PASSES; pass += 1) {
      touching = false;
      for (let one = 0; one < dice.length; one += 1) {
        for (let other = one + 1; other < dice.length; other += 1) {
          const distance = Math.hypot(dice[other].x - dice[one].x, dice[other].y - dice[one].y);
          const overlap = (girths[one] + girths[other]) * (1 - closeness) - distance;
          if (overlap > 0) {
            touching = true;
            const [alongX, alongY] = wayTo(dice[one], dice[other], distance);
            let share = 0.5;
            if (one === held) share = 0;
            else if (other === held) share = 1;
            const back = overlap * share;
            const forth = overlap - back;
            place(one, dice[one].x - alongX * back, dice[one].y - alongY * back);
            place(other, dice[other].x + alongX * forth, dice[other].y + alongY * forth);
          }
        }
      }
      dice.forEach((die, index) => placeWithin(index, die, reach));
    }
  };

  const followStirring = (seconds: number) => {
    nextWhimIn -= seconds;
    if (nextWhimIn <= 0) {
      nextWhimIn = between(STIR_WHIM);
      turning = between(STIR) * stir * (random() < 0.5 ? -1 : 1);
    }
    turn += (turning - turn) * approach(seconds, STIR_LAG);
  };

  /** One moment of the hand moving to this point, taking the dice along. */
  const carry = (seconds: number, to: TablePoint, reach: Reach) => {
    if (seconds <= 0 || held === undefined) return;
    followStirring(seconds);
    const before = dice.map(({ x, y }) => ({ x, y }));
    placeWithin(held, to, reach);
    const hand = dice[held];
    const handX = ((hand.x - before[held].x) / seconds) * CARRIED_SHARE;
    const handY = ((hand.y - before[held].y) / seconds) * CARRIED_SHARE;
    const change = approach(seconds, FOLLOW_LAG);
    for (const [index, die] of dice.entries()) {
      die.pickedIn -= seconds;
      const dx = hand.x - die.x;
      const dy = hand.y - die.y;
      const distance = Math.hypot(dx, dy);
      const picked = die.pickedIn <= 0;
      const speed = Math.min(FASTEST_GATHER, CLING + Math.max(0, distance - grasp) / GATHER_LAG);
      const pull = distance > 0 ? speed / distance : 0;
      const orbit = turn * (1 - closeness);
      const [aimX, aimY] = picked ? [handX + dx * pull + dy * orbit, handY + dy * pull - dx * orbit] : [0, 0];
      die.velocityX += (aimX - die.velocityX) * change;
      die.velocityY += (aimY - die.velocityY) * change;
      if (index !== held) place(index, die.x + die.velocityX * seconds, die.y + die.velocityY * seconds);
    }
    separate(reach);
    // A die stopped by another has lost its speed: what counts is the way it really went.
    for (const [index, die] of dice.entries()) {
      die.velocityX = (die.x - before[index].x) / seconds;
      die.velocityY = (die.y - before[index].y) / seconds;
    }
  };

  return {
    /** Where each die is, in the order they were given. */
    get spots(): TablePoint[] { return dice.map(({ x, y }) => ({ x, y })); },
    grab(index: number) {
      held = index;
      const { x, y } = dice[index];
      const closest = [...dice].sort((one, other) => Math.hypot(one.x - x, one.y - y) - Math.hypot(other.x - x, other.y - y));
      for (const [rank, die] of closest.entries()) {
        die.pickedIn = (rank / closest.length) * PICKUP_SPAN;
        die.velocityX = 0;
        die.velocityY = 0;
      }
    },
    carry,
    attract(share: number) { closeness = share; },
    /** The dice already gathered around this point, for players who want no animation. */
    carryAtOnce(to: TablePoint, reach: Reach) {
      for (let step = 0; step < GATHERED_STEPS; step += 1) carry(GATHERED_STEP_SECONDS, to, reach);
    },
    /** The hand opens here. Dice it had no time to gather leave from where they are. */
    release(index: number, to: TablePoint, reach: Reach) {
      held = index;
      placeWithin(index, to, reach);
      separate(reach);
    },
    /** Every die goes back to its place on the table. */
    putBack(seconds: number, home: TablePoint[]) {
      const progress = approach(seconds, RETURN_LAG);
      const aside = progress * (1 - progress) * RETURN_CURVE;
      dice.forEach(({ x, y }, index) => {
        const dx = home[index].x - x;
        const dy = home[index].y - y;
        place(index, x + dx * progress - dy * aside, y + dy * progress + dx * aside);
      });
      held = undefined;
      separate(NO_EDGE);
    },
  };
}
