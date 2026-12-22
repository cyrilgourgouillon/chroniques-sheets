import { Color } from 'three';
import {
  scale, unit, dot, type Vector,
} from '../model/dieMesh';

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

const GEMS = {
  ruby: { hue: 352, metal: GOLD, ramp: ['#2b0530', '#7d0a44', '#d01f45', '#ff6a4d', '#ffc27a'] },
  amber: { hue: 32, metal: SILVER, ramp: ['#3b0a2a', '#8e1f1c', '#d9560f', '#f99a1d', '#ffd968'] },
  emerald: { hue: 145, metal: GOLD, ramp: ['#03183a', '#04505a', '#07905c', '#4cc95c', '#d6f27a'] },
  lagoon: { hue: 185, metal: GOLD, ramp: ['#1a0f55', '#0b4a8f', '#0a8fae', '#2fd3bd', '#b9f7b8'] },
  sapphire: { hue: 218, metal: GOLD, ramp: ['#1f0647', '#2b1f9c', '#1f5fe0', '#2fa8ff', '#9af0ff'] },
  amethyst: { hue: 272, metal: GOLD, ramp: ['#120a46', '#4a1a9e', '#8c35e0', '#e254cf', '#ffab9e'] },
} as const satisfies Record<string, Gem>;

type GemName = keyof typeof GEMS;

/** A discarded die loses its colour. */
export const SMOKE: Gem = { hue: 0, metal: SILVER, ramp: ['#141416', '#2f3034', '#505257', '#7b7e85', '#b4b7bd'] };

/** Each die of the set has its own gem, so a mixed roll reads at a glance. */
const SET: Partial<Record<number, GemName>> = {
  4: 'emerald', 6: 'sapphire', 8: 'amethyst', 10: 'amber', 12: 'lagoon',
};

const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

/** The d20 takes the gem closest to the theme. The die that had it gets the ruby in exchange. */
export function pickGem(sides: number, themeColor: string): Gem {
  const hue = new Color(themeColor).getHSL({ h: 0, s: 0, l: 0 }).h * 360;
  const names = Object.keys(GEMS) as GemName[];
  const theme = names.reduce((best, name) => (hueGap(GEMS[name].hue, hue) < hueGap(GEMS[best].hue, hue) ? name : best));
  const own = SET[sides];
  if (!own) return GEMS[theme];
  return own === theme ? GEMS.ruby : GEMS[own];
}

/** Light enters from the top left and leaves through the opposite side. */
const GRAIN = unit([-0.42, 0.62, 0.66]);

/** Cheap swirls: sines bent by other sines, continuous across the whole solid. */
function marble([x, y, z]: Vector) {
  const bend = Math.sin(x * 2.3 + z * 1.7) + Math.sin(y * 2.9 - x * 1.3);
  const vein = Math.sin(x * 3.1 + y * 2.2 - z * 2.6 + bend * 1.35);
  return vein * 0.6 + Math.sin(vein * 2.4 + z * 3.7 + bend) * 0.4;
}

/** Colour of the resin at a point of the die, as sRGB channels from 0 to 255. */
export function createGemShader({ ramp }: Gem) {
  const stops = ramp.map((color) => {
    const { r, g, b } = new Color(color).convertLinearToSRGB();
    return [r * 255, g * 255, b * 255] as const;
  });
  return (point: Vector): Vector => {
    const depth = 0.44 + dot(point, GRAIN) * 0.44 + marble(scale(point, 1.05)) * 0.2;
    const position = Math.min(0.999, Math.max(0, depth)) * (stops.length - 1);
    const index = Math.floor(position);
    const blend = position - index;
    const smooth = blend * blend * (3 - 2 * blend);
    const [from, to] = [stops[index], stops[index + 1]];
    return [0, 1, 2].map((channel) => from[channel] + (to[channel] - from[channel]) * smooth) as Vector;
  };
}
