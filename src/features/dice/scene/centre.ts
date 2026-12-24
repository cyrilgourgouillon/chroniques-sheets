import { Quaternion, Vector3 } from 'three';
import { clamp01, type EffectView } from './criticalEffect';
import type { DieFigure } from './dieFigure';

/** How long the die takes to come to the middle of the view, in seconds. Its scene only starts there. */
export const ARRIVES = 0.36;
/** What a scene shows on each side of the die, in die radii. */
const REACH = 5;
/** No other die lies closer than this to the one that plays. */
const APART = 2.8;
/** For a die as large as the sun. */
export const FAR_APART = 4;

interface Place { x: number; y: number }

const eased = (share: number) => clamp01(share) ** 2 * (3 - 2 * clamp01(share));

/** Where a scene plays: in the middle of the view, a little away from the result when it would hide some of it. */
export function centreOf({ height, unit, card = 0 }: EffectView): Place {
  const taken = Math.abs(card) / unit;
  // Rather a little behind the result than off the screen: the top of a scene says more than its foot.
  return { x: 0, y: Math.sign(card) * Math.min(taken * 0.38, Math.max(0, REACH + taken - height / unit / 2)) };
}

/** The way of a die to the middle, from where it fell: in one hop, higher when it comes from further. It lands upright, for its number to be read. */
export function comeTo(centre: Place, { object, askew }: Pick<DieFigure, 'object' | 'askew'>) {
  const [far, up] = [centre.x - object.position.x, centre.y - object.position.y];
  const turn = askew();
  const high = Math.min(1.7, 0.35 + Math.hypot(far, up) * 0.14);
  return (seconds: number) => {
    const share = eased(seconds / ARRIVES);
    return {
      x: far * share, y: up * share, turn: turn * share, lift: 4 * share * (1 - share) * high,
    };
  };
}

const VERTICAL = new Vector3(0, 0, 1);
/** What a scene takes from the die, it takes from it as it will be there: upright. */
export function asUpright({ object, askew }: Pick<DieFigure, 'object' | 'askew'>, prepare: () => void) {
  const fallen = object.quaternion.clone();
  object.quaternion.premultiply(new Quaternion().setFromAxisAngle(VERTICAL, askew()));
  prepare();
  object.quaternion.copy(fallen);
}

/** The others make room, if they lie where it goes. */
export function makeRoom(centre: Place, { object }: Pick<DieFigure, 'object'>, apart = APART) {
  const [left, up] = [object.position.x - centre.x, object.position.y - centre.y];
  const away = Math.hypot(left, up);
  const push = away < apart ? apart - away : 0;
  const [x, y] = away > 0.01 ? [(left / away) * push, (up / away) * push] : [push, 0];
  return (seconds: number) => ({ x: x * eased(seconds / ARRIVES), y: y * eased(seconds / ARRIVES) });
}
