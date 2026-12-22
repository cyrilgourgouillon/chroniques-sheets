import { Quaternion, Vector3 } from 'three';
import type { TablePoint } from '../model/throwPhysics';
import { approach } from './approach';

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
const MAX_ROLL = 20;
/** A hand that goes round in circles winds the die up like a top, once it is fast enough to mean it. */
const TWIST_SHARE = 0.7;
const MAX_TWIST = 14;
const TWIST_FROM_SPEED = 5;
/** Time taken to follow: the lower, the more abrupt. */
const TURN_LAG = 0.26;
const HAND_LAG = 0.09;
const LIFT_LAG = 0.15;
const SETTLE_LAG = 0.075;

/**
 * A die toyed with in the hand. It turns about an axis that keeps drifting, at a pace that keeps
 * changing, so no two seconds look alike, nor do two dice held together.
 */
export function createHeldMotion(flat: Quaternion, random: () => number = Math.random) {
  const between = ([min, max]: Range) => min + (max - min) * random();
  const rotation = flat.clone();
  const axis = new Vector3(0.8, 0.6, 0);
  const whim = new Vector3();
  const roll = new Vector3();
  const pushed = new Vector3();
  const velocity = new Vector3();
  /** Everything that turns the die now. It leaves the hand with it. */
  const turn = new Vector3();
  /** Where the hand is going, and how fast, without its trembling. */
  const course = new Vector3();
  const step = new Quaternion();
  let height = 0;
  let lift = 0;
  let nextWhimIn = 0;

  const followWhim = (seconds: number) => {
    nextWhimIn -= seconds;
    if (nextWhimIn <= 0) {
      nextWhimIn = between(WHIM);
      // Mostly tumbling: spinning like a top would keep the same face in view.
      axis.add(pushed.set(between([-1.2, 1.2]), between([-1.2, 1.2]), between([-0.6, 0.6]))).normalize();
      whim.copy(axis).multiplyScalar(between(random() < FLICK_ODDS ? FLICK : PACE));
      height = between(LIFT);
    }
    lift += (height - lift) * approach(seconds, LIFT_LAG);
  };

  /** How fast the hand is changing direction, in radians per second. */
  const followCourse = (seconds: number, travel: TablePoint) => {
    const heading = Math.atan2(course.y, course.x);
    const moving = course.length() > TWIST_FROM_SPEED;
    course.lerp(pushed.set(travel.x / seconds, travel.y / seconds, 0), approach(seconds, HAND_LAG));
    if (!moving || course.length() < TWIST_FROM_SPEED) return 0;
    const change = Math.atan2(course.y, course.x) - heading;
    return Math.atan2(Math.sin(change), Math.cos(change)) / seconds;
  };

  return {
    rotation,
    turn,
    /** Height above its place on the table. */
    get lift() { return lift; },
    /** Moves on in time, with the way the hand has just carried the die. */
    hold(seconds: number, travel: TablePoint) {
      if (seconds <= 0) return;
      followWhim(seconds);
      const twist = followCourse(seconds, travel) * TWIST_SHARE;
      pushed.set(-travel.y, travel.x, 0).multiplyScalar(ROLL_PER_RADIUS / seconds).clampLength(0, MAX_ROLL);
      pushed.z = Math.max(-MAX_TWIST, Math.min(MAX_TWIST, twist));
      roll.lerp(pushed, approach(seconds, HAND_LAG));
      velocity.lerp(whim, approach(seconds, TURN_LAG));
      turn.addVectors(velocity, roll);
      const speed = turn.length();
      if (speed > 0) rotation.premultiply(step.setFromAxisAngle(pushed.copy(turn).divideScalar(speed), speed * seconds)).normalize();
    },
    /** Back on the table, on the face it was picked up from. */
    settle(seconds: number) {
      if (seconds <= 0) return;
      const progress = approach(seconds, SETTLE_LAG);
      rotation.slerp(flat, progress);
      lift -= lift * progress;
      velocity.set(0, 0, 0);
      roll.set(0, 0, 0);
      turn.set(0, 0, 0);
      course.set(0, 0, 0);
      nextWhimIn = 0;
    },
  };
}
