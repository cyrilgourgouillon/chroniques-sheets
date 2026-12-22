import { Quaternion, Vector3 } from 'three';
import type { TablePoint } from '../model/throwPhysics';

type Range = [min: number, max: number];

/** Speeds in radians per second, durations in seconds, heights in die radii. */
const PACE: Range = [1.6, 5.2];
/** Now and then, the fingers flick the die. */
const FLICK: Range = [7, 9.5];
const FLICK_ODDS = 0.18;
/** How long the die keeps turning the same way. */
const WHIM: Range = [0.35, 1.25];
const LIFT: Range = [1.2, 2.1];
/** Turn given by each radius the hand travels, as if the die rolled along the palm. */
const ROLL_PER_RADIUS = 0.45;
const MAX_ROLL = 13;
/** Time taken to follow: the lower, the more abrupt. */
const TURN_LAG = 0.26;
const HAND_LAG = 0.09;
const LIFT_LAG = 0.15;
const SETTLE_LAG = 0.075;

/** Share of the way covered in this time, whatever the frame rate. */
const approach = (seconds: number, lag: number) => 1 - Math.exp(-seconds / lag);

/**
 * A die toyed with in the hand. It turns about an axis that keeps drifting, at a pace that keeps
 * changing, so no two seconds look alike, nor do two dice held together.
 */
export function createHeldMotion(flat: Quaternion, spin: number, random: () => number = Math.random) {
  const between = ([min, max]: Range) => min + (max - min) * random();
  const rotation = flat.clone();
  const axis = new Vector3(0.8, 0.6, 0);
  const whim = new Vector3();
  const roll = new Vector3();
  const pushed = new Vector3();
  const velocity = new Vector3();
  const turn = new Quaternion();
  let height = 0;
  let lift = 0;
  let nextWhimIn = 0;

  const followWhim = (seconds: number) => {
    nextWhimIn -= seconds;
    if (nextWhimIn <= 0) {
      nextWhimIn = between(WHIM);
      // Mostly tumbling: spinning like a top would keep the same face in view.
      axis.add(pushed.set(between([-1.2, 1.2]), between([-1.2, 1.2]), between([-0.6, 0.6]))).normalize();
      whim.copy(axis).multiplyScalar(between(random() < FLICK_ODDS ? FLICK : PACE) * spin);
      height = between(LIFT);
    }
    lift += (height - lift) * approach(seconds, LIFT_LAG);
  };

  return {
    rotation,
    /** Height above its place on the table. */
    get lift() { return lift; },
    /** Moves on in time, with the way the hand has just carried the die. */
    hold(seconds: number, travel: TablePoint) {
      if (seconds <= 0) return;
      followWhim(seconds);
      pushed.set(-travel.y, travel.x, 0).multiplyScalar((ROLL_PER_RADIUS * spin) / seconds).clampLength(0, MAX_ROLL);
      roll.lerp(pushed, approach(seconds, HAND_LAG));
      velocity.lerp(whim, approach(seconds, TURN_LAG));
      pushed.addVectors(velocity, roll);
      const speed = pushed.length();
      if (speed > 0) rotation.premultiply(turn.setFromAxisAngle(pushed.divideScalar(speed), speed * seconds)).normalize();
    },
    /** Back on the table, on the face it was picked up from. */
    settle(seconds: number) {
      if (seconds <= 0) return;
      const progress = approach(seconds, SETTLE_LAG);
      rotation.slerp(flat, progress);
      lift -= lift * progress;
      velocity.set(0, 0, 0);
      roll.set(0, 0, 0);
      nextWhimIn = 0;
    },
  };
}
