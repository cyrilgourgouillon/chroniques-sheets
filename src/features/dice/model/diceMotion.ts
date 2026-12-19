const NORMAL_MOTION = 100;
const MAX_MOTION = 300;
export const DICE_MOTION_SLIDER_MAX = 150;

export function readDiceMotion(value: unknown) {
  const percentage = typeof value === 'string' && value.trim() ? Number(value) : value;
  if (typeof percentage !== 'number' || !Number.isFinite(percentage)) return NORMAL_MOTION;
  return Math.min(MAX_MOTION, Math.max(0, Math.round(percentage)));
}

/** Reserve the first two thirds of the track for normal and gentler throws. */
const BOOST_RATE = (MAX_MOTION - NORMAL_MOTION) / (DICE_MOTION_SLIDER_MAX - NORMAL_MOTION);

export function diceMotionFromPosition(position: number) {
  return position <= NORMAL_MOTION ? position : NORMAL_MOTION + (position - NORMAL_MOTION) * BOOST_RATE;
}

export function diceMotionToPosition(percentage: number) {
  return percentage <= NORMAL_MOTION ? percentage : NORMAL_MOTION + (percentage - NORMAL_MOTION) / BOOST_RATE;
}
