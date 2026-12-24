import { Vector3 } from 'three';

/** How stiff a jelly is, and how fast it calms down. */
const [STIFFNESS, CALM] = [430, 5.5];
/** What a shock does to it, and the hardest one that it feels. */
const [SOFTNESS, HARDEST] = [0.52, 20];
const LONGEST_STEP = 1 / 90;
const STILL = 0.004;
const AXES = ['x', 'y', 'z'] as const;

/** A jelly that is moved about: each time its speed changes at once, it squashes that way, then trembles. */
export function createWobble() {
  const [last, speed, now, squash, pace, stretch] = Array.from({ length: 6 }, () => new Vector3());
  let since: number | undefined;
  return {
    /** Follows it to where it is at a time, in seconds. Gives back its size along each axis of the table. */
    feel(position: Vector3, seconds: number) {
      const elapsed = since === undefined ? 0 : Math.min(0.1, seconds - since);
      if (since === undefined) last.copy(position);
      since = seconds;
      if (elapsed > 0) {
        now.subVectors(position, last).divideScalar(elapsed);
        AXES.forEach((axis) => { pace[axis] -= SOFTNESS * Math.min(HARDEST, Math.abs(now[axis] - speed[axis])); });
        speed.copy(now);
        last.copy(position);
      }
      for (let left = elapsed; left > 0; left -= LONGEST_STEP) {
        const step = Math.min(left, LONGEST_STEP);
        AXES.forEach((axis) => {
          pace[axis] -= (STIFFNESS * squash[axis] + CALM * pace[axis]) * step;
          squash[axis] = Math.max(-0.34, Math.min(0.34, squash[axis] + pace[axis] * step));
        });
      }
      // It never loses anything: squashed one way, it is wider the other way.
      const mean = (squash.x + squash.y + squash.z) / 3;
      return stretch.set(Math.exp(squash.x - mean), Math.exp(squash.y - mean), Math.exp(squash.z - mean));
    },
    get isStill() { return AXES.every((axis) => Math.abs(squash[axis]) < STILL && Math.abs(pace[axis]) < STILL * 20); },
  };
}
