/** Colours of a resin, from its shaded depths to where the light comes through. */
export interface Gem {
  /** Hue the gem is matched on, in degrees. */
  hue: number;
  ramp: readonly string[];
  /** Metal of the numerals, from the lit side to the other. */
  metal: readonly string[];
}

const GOLD = ['#fffbe6', '#ffe08a', '#e2a63e', '#fff0b8'];
const SILVER = ['#ffffff', '#eaf2ff', '#aebfd6', '#ffffff'];

/** The third colour of each ramp is the one its die keeps on the page: see `themes.css`. */
export const GEMS = {
  ruby: { hue: 352, metal: GOLD, ramp: ['#2b0530', '#7d0a44', '#d01f45', '#ff6a4d', '#ffc27a'] },
  amber: { hue: 32, metal: SILVER, ramp: ['#3b0a2a', '#8e1f1c', '#d9560f', '#f99a1d', '#ffd968'] },
  emerald: { hue: 145, metal: GOLD, ramp: ['#03183a', '#04505a', '#07905c', '#4cc95c', '#d6f27a'] },
  lagoon: { hue: 185, metal: GOLD, ramp: ['#1a0f55', '#0b4a8f', '#0a8fae', '#2fd3bd', '#b9f7b8'] },
  sapphire: { hue: 218, metal: GOLD, ramp: ['#1f0647', '#2b1f9c', '#1f5fe0', '#2fa8ff', '#9af0ff'] },
  amethyst: { hue: 272, metal: GOLD, ramp: ['#120a46', '#4a1a9e', '#8c35e0', '#e254cf', '#ffab9e'] },
} as const satisfies Record<string, Gem>;

export type GemName = keyof typeof GEMS;

/** A discarded die loses its colour. */
export const SMOKE: Gem = { hue: 0, metal: SILVER, ramp: ['#141416', '#2f3034', '#505257', '#7b7e85', '#b4b7bd'] };

const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

export const closestGem = (hue: number) => (Object.keys(GEMS) as GemName[])
  .reduce((best, name) => (hueGap(GEMS[name].hue, hue) < hueGap(GEMS[best].hue, hue) ? name : best));

/** Cheap swirls: sines bent by other sines, continuous across the whole solid. */
export function marble(x: number, y: number, z: number) {
  const bend = Math.sin(x * 2.3 + z * 1.7) + Math.sin(y * 2.9 - x * 1.3);
  const vein = Math.sin(x * 3.1 + y * 2.2 - z * 2.6 + bend * 1.35);
  return vein * 0.6 + Math.sin(vein * 2.4 + z * 3.7 + bend) * 0.4;
}
