import { PREFERENCE_LIMITS } from '@/shared/preferences';

const NORMAL_PERCENTAGE = 100;
export const DICE_MOTION_SLIDER_MAX = 150;

/** Reserve the first two thirds of the track for normal and gentler throws. */
const BOOST_RATE = (PREFERENCE_LIMITS.diceThrowPower.max - NORMAL_PERCENTAGE) / (DICE_MOTION_SLIDER_MAX - NORMAL_PERCENTAGE);

export function diceMotionFromPosition(position: number) {
  return position <= NORMAL_PERCENTAGE ? position : NORMAL_PERCENTAGE + (position - NORMAL_PERCENTAGE) * BOOST_RATE;
}

export function diceMotionToPosition(percentage: number) {
  return percentage <= NORMAL_PERCENTAGE ? percentage : NORMAL_PERCENTAGE + (percentage - NORMAL_PERCENTAGE) / BOOST_RATE;
}
