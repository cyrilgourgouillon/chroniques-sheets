import { DataTexture, LinearFilter, RepeatWrapping } from 'three';
import { once } from './textures';

const SIZE = 256;

/** The same chance each time, from a whole number. */
export const chanceOf = (seed: number) => {
  let state = (seed * 7919 + 1) % 2147483647;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
};

/** Clouds at several scales, whose sides meet. `coarse` is how many puffs the largest scale has. */
export function drift(size: number, coarse: number, octaves: number, seed: number) {
  const sum = new Float32Array(size * size);
  const chance = chanceOf(seed);
  const [from, to, way] = [new Uint16Array(size), new Uint16Array(size), new Float32Array(size)];
  for (let octave = 0, puffs = coarse, share = 1; octave < octaves; octave += 1, puffs *= 2, share *= 0.52) {
    const heights = Float32Array.from({ length: puffs * puffs }, chance);
    // Where each point falls between two puffs, the same for rows and columns.
    for (let index = 0; index < size; index += 1) {
      const at = (index / size) * puffs;
      from[index] = Math.floor(at);
      to[index] = (from[index] + 1) % puffs;
      const left = at - from[index];
      way[index] = left * left * (3 - 2 * left);
    }
    for (let y = 0; y < size; y += 1) {
      const under = from[y] * puffs;
      const over = to[y] * puffs;
      for (let x = 0; x < size; x += 1) {
        const low = heights[under + from[x]] + (heights[under + to[x]] - heights[under + from[x]]) * way[x];
        const high = heights[over + from[x]] + (heights[over + to[x]] - heights[over + from[x]]) * way[x];
        sum[y * size + x] += share * (low + (high - low) * way[y]);
      }
    }
  }
  let [least, most] = [Infinity, -Infinity];
  for (let index = 0; index < sum.length; index += 1) {
    least = Math.min(least, sum[index]);
    most = Math.max(most, sum[index]);
  }
  for (let index = 0; index < sum.length; index += 1) sum[index] = (sum[index] - least) / (most - least);
  return sum;
}

/** What the sky is made of, computed once instead of at each point of each picture: large clouds in red, others in green, and fine ones in blue. */
export const cloudMapOnce = once(() => {
  const layers = [drift(SIZE, 4, 5, 3), drift(SIZE, 4, 5, 11), drift(SIZE, 24, 3, 23)];
  const texels = new Uint8Array(SIZE * SIZE * 4).fill(255);
  layers.forEach((layer, channel) => layer.forEach((height, index) => { texels[index * 4 + channel] = Math.round(height * 255); }));
  const map = new DataTexture(texels, SIZE, SIZE);
  // Without smaller copies of it: a turn around the sun would show where it begins.
  Object.assign(map, {
    wrapS: RepeatWrapping, wrapT: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearFilter, needsUpdate: true,
  });
  return map;
});
