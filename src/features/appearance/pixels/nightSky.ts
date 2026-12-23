import { isWoven } from '@/shared/utils/weave';
import { mix, rgb } from './color';
import type { PixelGrid } from './PixelGrid';
import { drawRows } from './rows';

/** When and where each star starts to fall. */
const FALLS = [[4, 58, 2], [13, 122, 1], [17, 92, 6], [30, 76, 1], [34, 128, 9], [41, 104, 2], [57, 46, 4]] as const;
const SHOWER = 64;
const TRAIL = 15;

/** A shower of them, that starts again. */
export function drawShootingStars(picture: PixelGrid, tick: number) {
  const now = tick % SHOWER;
  for (const [start, left, top] of FALLS) {
    const age = now - start;
    if (age < 0 || age > 9) continue; // eslint-disable-line no-continue -- it is not falling
    const head = Math.min(age, 7) * 4;
    // Its light goes out from the tail.
    const length = age > 6 ? TRAIL - (age - 6) * 4 : Math.min(TRAIL, head + 2);
    for (let step = 0; step < length; step += 1) {
      const x = left - head + step;
      const y = top + Math.round((head - step) * 0.45);
      const below = picture.at(x, y);
      if (below) picture.set(x, y, mix(below, rgb(step < 3 ? '#ffffff' : '#bcd4ff'), 1 - (step / (TRAIL + 2)) ** 1.6));
    }
  }
}

export const FULL_MOON = { x: 104, y: 14, radius: 9 };

export function drawFullMoon(picture: PixelGrid) {
  const { x: centerX, y: centerY, radius } = FULL_MOON;
  picture.glow(centerX, centerY, 30, '#7f95dc', 0.55);
  picture.glow(centerX, centerY, 17, '#c3d0ff', 0.7);
  const seas = [[-2, -4, 3.1], [-5, -1, 2.2], [1, -1, 1.6], [4, -5, 1.2], [3, 5, 1.6], [-4, 5, 1.1]] as const;
  picture.fill(centerX - radius, centerY - radius, radius * 2 + 1, radius * 2 + 1, (x, y) => {
    const [across, down] = [x - centerX, y - centerY];
    if (Math.hypot(across, down) > radius) return null;
    if (seas.some(([left, top, reach]) => Math.hypot(across - left, down - top) < reach)) return '#d9d3b4';
    return across - down * 0.4 > radius * 0.62 ? '#e6dfbe' : '#fbf7df';
  });
}

const BAT = [
  ['b.....b', 'bb.b.bb', '.bbbbb.', '...b...'],
  ['.......', '..b.b..', 'bbbbbbb', 'b..b..b'],
].map((rows) => drawRows(rows, { b: '#141a38' }));

/** Three of them, one behind the other, across the moon. */
export function drawBats(picture: PixelGrid, tick: number) {
  for (const [late, height, pace] of [[0, 13, 1.15], [9, 8, 1.05], [22, 18, 1.3]] as const) {
    const now = (tick % 150) - late;
    const x = Math.round(140 - now * pace);
    if (now > 0) picture.stamp(BAT[Math.floor((tick + late) / 2) % 2], x, Math.round(height + Math.sin(now * 0.3) * 2));
  }
}

const CURTAINS = [
  {
    foot: 24, height: 17, from: '#54f0a8', to: '#7a5cff', phase: 0,
  },
  {
    foot: 15, height: 11, from: '#3ec9c0', to: '#b45cf0', phase: 2.4,
  },
] as const;

/** Curtains of light that sway over the trees. */
export function drawNorthernLights(picture: PixelGrid, tick: number) {
  const now = tick * 0.045;
  for (const {
    foot, height, from, to, phase,
  } of CURTAINS) {
    const [low, high] = [rgb(from), rgb(to)];
    for (let x = 0; x < picture.width; x += 1) {
      const base = foot + 4 * Math.sin(x * 0.052 + now + phase) + 2 * Math.sin(x * 0.13 - now * 1.6 + phase);
      // Folds, brighter where the curtain turns.
      const strength = 0.55 + 0.45 * Math.sin(x * 0.21 + 2.2 * Math.sin(x * 0.047 + now) + phase);
      const top = Math.max(0, Math.floor(base - height));
      picture.fill(x, top, 1, Math.floor(base) - top + 1, (column, y) => {
        const below = picture.at(column, y);
        const rise = (base - y) / height;
        const share = strength * (rise < 0.1 ? 0.7 : 1.25 - rise * 1.15) + 0.05;
        // The moon outshines them.
        if (!below || below[0] > 200) return null;
        return isWoven(column, y, share) ? mix(below, mix(low, high, Math.min(1, rise)), 0.34 + strength * 0.3) : null;
      });
    }
  }
}
