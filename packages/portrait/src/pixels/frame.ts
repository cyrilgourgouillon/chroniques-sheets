import { mix, rgb, type PixelGrid } from '@chroniques/common/pixels';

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
/** The same metals, for a frame of another shape. */
export const METAL_RINGS: Record<Metal, { dark: string; metal: string; shine: string }> = METALS;

/** Each tier of play has its metal. */
const TIERS: readonly [level: number, metal: Metal][] = [[17, 'legend'], [11, 'gold'], [5, 'silver']];
export const metalOf = (level: number): Metal => TIERS.find(([from]) => level >= from)?.[1] ?? 'bronze';

const CORNER = 3;

/** The frame while it is cast again: how far the metal has run, from 0 to 1, and what it takes the place of. */
export interface Casting {
  from: Metal;
  at: number;
}

const MOLTEN = 9;
const HEAT = ['#ffffff', '#fff3b0', '#ffd45e', '#ffae3a', '#f47a26'];

/** A metal rim with cut corners. The character is then drawn in front of it. */
export function drawFrame(picture: PixelGrid, name: Metal, casting?: Casting) {
  const { width, height } = picture;
  const middle = (width - 1) / 2;
  // It is poured at the top, runs down both sides and meets at the foot.
  const front = casting ? casting.at * (width + height + MOLTEN) : Infinity;
  const wayTo = (x: number, y: number) => {
    const aside = Math.abs(x - middle);
    if (Math.min(x, width - 1 - x) <= Math.min(y, height - 1 - y)) return middle + y;
    return y < height / 2 ? aside : middle * 2 + height - aside;
  };
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const across = Math.min(x, width - 1 - x);
      const down = Math.min(y, height - 1 - y);
      const depth = Math.min(across, down, across + down - CORNER);
      const behind = front - wayTo(x, y);
      const { dark, metal, shine } = METALS[casting && behind < 0 ? casting.from : name];
      if (depth < 0) picture.set(x, y, null);
      else if (depth < 2 && behind >= 0 && behind < MOLTEN) picture.set(x, y, HEAT[Math.floor((behind / MOLTEN) * HEAT.length)]);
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
