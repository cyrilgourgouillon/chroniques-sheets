import { useEffect, useState } from 'react';
import { prefersStillness } from '@chroniques/common';
import { AT_REST, type Pose } from '@chroniques/portrait';

export const SMILING: Pose = { eyes: 'happy', lift: 0 };
const HOP = [3, 5, 5, 3, 0, 2, 0];
const STEP_MS = 70;
const LASTS_MS = 1100;

/** Whoever has just been chosen is glad of it. */
export function useJoy(chosen: string | null) {
  const [pose, setPose] = useState(AT_REST);
  useEffect(() => {
    if (!chosen) return undefined;
    const lifts = prefersStillness() ? [0] : HOP;
    const timers = lifts.map((lift, step) => setTimeout(() => setPose({ eyes: 'happy', lift }), (step + 1) * STEP_MS));
    timers.push(setTimeout(() => setPose(AT_REST), LASTS_MS));
    return () => {
      timers.forEach(clearTimeout);
      setPose(AT_REST);
    };
  }, [chosen]);
  return pose;
}
