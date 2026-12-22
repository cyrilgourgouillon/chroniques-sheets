import { mix, rgb } from './color';
import type { PixelGrid } from './PixelGrid';

/** From the outer edge to the light it catches, with the gem set at the foot. */
const METALS = {
  bronze: {
    dark: '#4a2418', metal: '#a55f35', shine: '#e8a868', gem: null,
  },
  silver: {
    dark: '#2c3448', metal: '#8d9bb0', shine: '#eaf2fa', gem: '#6fc3f0',
  },
  gold: {
    dark: '#5a3310', metal: '#d79a2e', shine: '#ffe795', gem: '#e2445c',
  },
  legend: {
    dark: '#2c1252', metal: '#a35be8', shine: '#ffd9ff', gem: '#5fe8c8',
  },
} as const;

export type Metal = keyof typeof METALS;

/** Each tier of play has its metal. */
const TIERS: readonly [level: number, metal: Metal][] = [[17, 'legend'], [11, 'gold'], [5, 'silver']];
export const metalOf = (level: number): Metal => TIERS.find(([from]) => level >= from)?.[1] ?? 'bronze';

const CORNER = 3;

/** A metal rim with cut corners. The character is then drawn in front of it. */
export function drawFrame(picture: PixelGrid, name: Metal) {
  const { width, height } = picture;
  const { dark, metal, shine } = METALS[name];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const across = Math.min(x, width - 1 - x);
      const down = Math.min(y, height - 1 - y);
      const depth = Math.min(across, down, across + down - CORNER);
      if (depth < 0) picture.set(x, y, null);
      else if (depth === 0) picture.set(x, y, dark);
      else if (depth === 1) picture.set(x, y, y === 1 || (y < height / 2 && x < width * 0.75) ? shine : metal);
      else if (depth === 2) picture.set(x, y, mix(picture.at(x, y) ?? rgb(dark), rgb(dark), 0.7));
    }
  }
}

/** The gem passes in front of the feet. */
export function drawGem(picture: PixelGrid, name: Metal) {
  const { dark, metal, gem } = METALS[name];
  if (!gem) return;
  const left = picture.width / 2 - 3;
  const top = picture.height - 4;
  picture.rect(left + 1, top, 4, 4, dark);
  picture.rect(left, top + 1, 6, 2, dark);
  picture.rect(left + 1, top + 1, 4, 2, gem);
  picture.rect(left + 2, top, 2, 1, metal);
  picture.set(left + 1, top + 1, '#ffffff');
  picture.set(left + 4, top + 2, dark);
}
