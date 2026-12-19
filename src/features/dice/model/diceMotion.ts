const NORMAL_PERCENTAGE = 100;
const MAX_MOTION = 300;
export const DICE_MOTION_SLIDER_MAX = 150;
export const DICE_SIZE_MIN = 50;
export const DICE_SIZE_MAX = 200;

function readPercentage(value: unknown, min: number, max: number) {
  const percentage = typeof value === 'string' && value.trim() ? Number(value) : value;
  if (typeof percentage !== 'number' || !Number.isFinite(percentage)) return NORMAL_PERCENTAGE;
  return Math.min(max, Math.max(min, Math.round(percentage)));
}

export function readDiceMotion(value: unknown) {
  return readPercentage(value, 0, MAX_MOTION);
}

export function readDiceSize(value: unknown) {
  return readPercentage(value, DICE_SIZE_MIN, DICE_SIZE_MAX);
}

/** Reserve the first two thirds of the track for normal and gentler throws. */
const BOOST_RATE = (MAX_MOTION - NORMAL_PERCENTAGE) / (DICE_MOTION_SLIDER_MAX - NORMAL_PERCENTAGE);

export function diceMotionFromPosition(position: number) {
  return position <= NORMAL_PERCENTAGE ? position : NORMAL_PERCENTAGE + (position - NORMAL_PERCENTAGE) * BOOST_RATE;
}

export function diceMotionToPosition(percentage: number) {
  return percentage <= NORMAL_PERCENTAGE ? percentage : NORMAL_PERCENTAGE + (percentage - NORMAL_PERCENTAGE) / BOOST_RATE;
}
