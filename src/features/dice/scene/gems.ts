import { Color } from 'three';
import {
  scale, unit, dot, type Vector,
} from '../model/dieMesh';
import {
  closestGem, GEMS, marble, type Gem, type GemName,
} from '../model/gems';

/** Each die of the set has its own gem, so a mixed roll reads at a glance. */
const SET: Partial<Record<number, GemName>> = {
  4: 'emerald', 6: 'sapphire', 8: 'amethyst', 10: 'amber', 12: 'lagoon',
};

/** The d20 takes the gem closest to the theme. The die that had it gets the ruby in exchange. */
export function pickGem(sides: number, themeColor: string): Gem {
  const theme = closestGem(new Color(themeColor).getHSL({ h: 0, s: 0, l: 0 }).h * 360);
  const own = SET[sides];
  if (!own) return GEMS[theme];
  return own === theme ? GEMS.ruby : GEMS[own];
}

/** Light enters from the top left and leaves through the opposite side. */
const GRAIN = unit([-0.42, 0.62, 0.66]);

/** Colour of the resin at a point of the die, as sRGB channels from 0 to 255. */
export function createGemShader({ ramp }: Gem) {
  const stops = ramp.map((color) => {
    const { r, g, b } = new Color(color).convertLinearToSRGB();
    return [r * 255, g * 255, b * 255] as const;
  });
  return (point: Vector): Vector => {
    const depth = 0.44 + dot(point, GRAIN) * 0.44 + marble(...scale(point, 1.05)) * 0.2;
    const position = Math.min(0.999, Math.max(0, depth)) * (stops.length - 1);
    const index = Math.floor(position);
    const blend = position - index;
    const smooth = blend * blend * (3 - 2 * blend);
    const [from, to] = [stops[index], stops[index + 1]];
    return [0, 1, 2].map((channel) => from[channel] + (to[channel] - from[channel]) * smooth) as Vector;
  };
}
