import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import { chanceOf, drift } from './cloudMap';
import { clamp01, TAU } from './criticalEffect';
import { once } from './textures';

const SIZE = 512;
/** The seas of the face that everybody knows, from its middle: across, up, and how wide. */
const SEAS = [[-0.36, 0.44, 0.36], [0.12, 0.36, 0.25], [0.36, 0.12, 0.28], [-0.55, 0, 0.42], [-0.2, -0.3, 0.27], [0.58, 0.38, 0.16], [0.56, -0.12, 0.2], [-0.6, -0.32, 0.2]] as const;
/** The young ones: what they threw out is still white, and goes far. */
const YOUNG = [[-0.12, -0.68, 0.075, 1], [-0.42, 0.08, 0.05, 0.5]] as const;
const CRATERS = 620;
const RAYS = 256;

const smooth = (share: number) => share * share * (3 - 2 * share);

/** The heights of the moon seen from here: it is a ball, and what is near its edge is seen from the side. */
function raise(clouds: Float32Array) {
  const heights = new Float32Array(SIZE * SIZE);
  const chance = chanceOf(5);
  for (let index = 0; index < heights.length; index += 1) heights[index] = 0.022 * clouds[index];
  /** A flat ground, its rim, and what was thrown around it. It wipes out what was there. */
  const dig = (x: number, y: number, size: number) => {
    const up = Math.sqrt(Math.max(0, 1 - x * x - y * y));
    const deep = size * 0.13;
    const reach = size * 1.9;
    const cellOf = (edge: number) => Math.round(clamp01((edge + 1) / 2) * (SIZE - 1));
    const [left, right, low, high] = [cellOf(x - reach), cellOf(x + reach), cellOf(y - reach), cellOf(y + reach)];
    for (let row = low; row <= high; row += 1) {
      const there = (row / (SIZE - 1)) * 2 - 1;
      for (let column = left; column <= right; column += 1) {
        const here = (column / (SIZE - 1)) * 2 - 1;
        const ground = 1 - here * here - there * there;
        if (ground > 0) {
          const index = row * SIZE + column;
          const away = Math.sqrt((here - x) ** 2 + (there - y) ** 2 + (Math.sqrt(ground) - up) ** 2) / size;
          if (away < 1) heights[index] = heights[index] * (0.35 + 0.65 * smooth(clamp01((away - 0.7) / 0.3))) + deep * (1.1 * smooth(clamp01((away - 0.42) / 0.58)) - 0.72);
          else if (away < 1.9) heights[index] += deep * 0.42 * Math.exp((1 - away) * 5) * (1.9 - away);
        }
      }
    }
  };
  // The largest are the oldest: they come first, and the others fall on them.
  const sizes = Array.from({ length: CRATERS }, () => 0.012 + 0.12 * chance() ** 7).sort((one, other) => other - one);
  sizes.forEach((size) => {
    const [up, around] = [1 - 0.99 * chance(), chance() * TAU];
    const flat = Math.sqrt(1 - up * up);
    dig(Math.cos(around) * flat, Math.sin(around) * flat, size);
  });
  YOUNG.forEach(([x, y, size]) => dig(x, y, size));
  return heights;
}

/** The face of the moon: which way its ground leans in red and green, how pale it is in blue, and how high in alpha. */
export const moonMapOnce = once(() => {
  const clouds = drift(SIZE, 5, 6, 41);
  const rays = drift(RAYS, 32, 2, 17);
  const heights = raise(clouds);
  const texels = new Uint8Array(SIZE * SIZE * 4);
  for (let row = 1; row < SIZE - 1; row += 1) {
    const y = (row / (SIZE - 1)) * 2 - 1;
    for (let column = 1; column < SIZE - 1; column += 1) {
      const index = row * SIZE + column;
      const x = (column / (SIZE - 1)) * 2 - 1;
      const up = Math.sqrt(Math.max(0, 1 - x * x - y * y));
      // Nobody sees what is behind it.
      if (up === 0) continue; // eslint-disable-line no-continue
      let sea = 0;
      for (let one = 0; one < SEAS.length; one += 1) {
        const sides = SEAS[one];
        sea = Math.max(sea, 1 - Math.sqrt((x - sides[0]) ** 2 + (y - sides[1]) ** 2) / sides[2] + (clouds[index] - 0.5) * 1.1);
      }
      let thrown = 0;
      for (let one = 0; one < YOUNG.length; one += 1) {
        const young = YOUNG[one];
        const away = Math.sqrt((x - young[0]) ** 2 + (y - young[1]) ** 2);
        const turned = Math.floor((Math.atan2(y - young[1], x - young[0]) / TAU + 0.5) * (RAYS - 1));
        const ray = clamp01((rays[(one * 90 + 40) * RAYS + turned] - 0.52) * 4);
        thrown += young[3] * (ray * Math.exp(-away * 2.4) * clamp01((away - young[2]) * 20) + 0.7 * Math.exp(-Math.max(0, away - young[2]) * 22));
      }
      const pale = 0.8 - 0.42 * smooth(clamp01(sea * 1.7)) + 0.24 * (clouds[index] - 0.5) + 0.3 * thrown + heights[index] * 3;
      texels[index * 4] = 255 * clamp01(0.5 - (heights[index + 1] - heights[index - 1]) * up * SIZE * 0.32);
      texels[index * 4 + 1] = 255 * clamp01(0.5 - (heights[index + SIZE] - heights[index - SIZE]) * up * SIZE * 0.32);
      texels[index * 4 + 2] = 255 * clamp01(pale);
      texels[index * 4 + 3] = 255 * clamp01(0.5 + heights[index] * 12);
    }
  }
  const map = new DataTexture(texels, SIZE, SIZE);
  return Object.assign(map, {
    magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true,
  });
});
