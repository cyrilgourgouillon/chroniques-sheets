import { isWoven } from '@/shared/utils/weave';
import { mix, rgb } from '../color';
import { INK } from '../layers';
import { PixelGrid } from '../PixelGrid';
import { drawRows } from '../rows';
import { shine } from './light';
import { PARTY, WAIST, type Place } from './place';
import { TABLEWARE } from './tableware';

interface House {
  left: number;
  width: number;
  /** Where the roof starts. */
  eaves: number;
  wall: string;
  roof: string;
  tiles: string;
  windows: readonly (readonly [x: number, y: number])[];
}

const HOUSES: readonly House[] = [
  {
    left: -4, width: 44, eaves: 30, wall: '#e8c79a', roof: '#a8473f', tiles: '#843540', windows: [[6, 8], [25, 8]],
  },
  {
    left: 44, width: 34, eaves: 36, wall: '#c9d0b8', roof: '#4d6f8a', tiles: '#3b566f', windows: [[12, 7]],
  },
  {
    left: 124, width: 34, eaves: 35, wall: '#e6b99a', roof: '#7a8a4a', tiles: '#5d6d3a', windows: [[5, 7], [20, 7]],
  },
  {
    left: 162, width: 44, eaves: 29, wall: '#dccfae', roof: '#b0623c', tiles: '#8c4a34', windows: [[7, 9], [26, 9]],
  },
];
const BEAM = '#5f3a35';

/** Plaster between beams, and a light in every window. */
function drawHouse(picture: PixelGrid, {
  left, width, eaves, wall, roof, tiles, windows,
}: House) {
  picture.rect(left, eaves, width, 40, wall);
  for (const x of [left, left + width - 2, left + Math.floor(width / 2) - 1]) picture.rect(x, eaves, 2, 40, BEAM);
  for (const y of [eaves, eaves + 17]) picture.rect(left, y, width, 2, BEAM);
  const pitch = Math.round(width * 0.44);
  picture.fill(left - 4, eaves - pitch, width + 8, pitch + 2, (x, y) => {
    const down = y - eaves + pitch;
    const across = Math.abs(x - left - width / 2 + 0.5);
    const reach = (down / pitch) * (width / 2 + 3);
    if (across > reach) return null;
    if (across > reach - 1.3 || y === eaves + 1) return INK;
    return (y + (x % 6 < 3 ? 1 : 0)) % 4 === 0 ? tiles : roof;
  });
  windows.forEach(([x, y]) => {
    picture.rect(left + x, eaves + y, 9, 8, BEAM);
    picture.rect(left + x + 1, eaves + y + 1, 7, 6, '#ffd97e');
    picture.rect(left + x + 4, eaves + y + 1, 1, 6, BEAM);
  });
}

const CLOCK = { x: 100, top: 13 };

function backdrop() {
  const picture = new PixelGrid(PARTY.width, PARTY.height);
  picture.fade(0, 64, ['#1f1a48', '#3a2a6a', '#74407c', '#c0607a', '#f3a070']);
  picture.dots('#ffe9d0', [12, 6], [33, 11], [59, 5], [77, 13], [118, 6], [139, 12], [157, 4], [184, 10], [90, 4]);
  // The belfry.
  picture.fill(CLOCK.x - 10, CLOCK.top, 21, 54, (x, y) => {
    if (Math.abs(x - CLOCK.x) === 10) return INK;
    if (x > CLOCK.x + 5) return y % 9 === 0 ? '#7d5a5c' : '#94706a';
    return y % 9 === 0 || (y % 9 < 4 && x === CLOCK.x - 4) ? '#a5807a' : '#c9a48e';
  });
  picture.fill(CLOCK.x - 12, CLOCK.top - 13, 25, 14, (x, y) => {
    const reach = (y - CLOCK.top + 13) * 0.92;
    if (Math.abs(x - CLOCK.x) > reach) return null;
    if (Math.abs(x - CLOCK.x) > reach - 1.2 || y === CLOCK.top) return INK;
    return x > CLOCK.x ? '#8f3a48' : '#b8504f';
  });
  picture.fill(CLOCK.x - 6, CLOCK.top + 3, 13, 13, (x, y) => {
    const away = Math.hypot(x - CLOCK.x, y - CLOCK.top - 9);
    if (away > 6.2) return null;
    return away > 5 ? BEAM : '#fff0c4';
  });
  picture.rect(CLOCK.x, CLOCK.top + 5, 1, 5, INK);
  picture.rect(CLOCK.x, CLOCK.top + 9, 3, 1, INK);
  HOUSES.forEach((house) => drawHouse(picture, house));
  picture.fade(62, PARTY.height, ['#7a5a62', '#5a414f']);
  return picture;
}

const PUMPKIN = drawRows(['....gg....', '..oooooo..', '.oahaahao.', 'oahaahaabo', 'oahaahaabo', '.oaaaabbo.', '..oooooo..'], {
  o: INK, g: '#5f8a3e', a: '#ee8a34', h: '#ffb25e', b: '#c96322',
});
const APPLES = drawRows(['...oo......', '..orho.oo..', '.oorrroryo.', 'orhorooryyo', 'orrrorhorro', '.ooooooooo.'], {
  o: INK, r: '#c93a40', h: '#ff8a7a', y: '#e8c24a',
});
const PIE = drawRows(['...ooooooo...', '.oottttttttoo', 'otthtthtthtto', 'okkkkkkkkkkko', '.ooooooooooo.'], TABLEWARE);
const FLOWERS = drawRows(['.p.y.p.', 'pypgypy', '.pgygp.', '.gggg..', '.obbbo.', '.obbbo.', '..ooo..'], {
  p: '#ff7fae', y: '#ffe07a', g: '#5f9a52', b: '#b0623c', o: INK,
});

/** A stall, with its cloth of two colours. */
function front() {
  const picture = new PixelGrid(PARTY.width, PARTY.height);
  picture.rect(4, WAIST, 192, 9, '#c98a55');
  picture.rect(4, WAIST, 192, 1, '#7a4a36');
  picture.rect(4, WAIST + 4, 192, 1, '#a5683f');
  picture.fill(2, WAIST + 9, 196, 12, (x, y) => {
    const stripe = Math.floor((x - 2) / 14);
    const middle = (x - 2) % 14;
    // Scallops hang from the edge.
    if (y - WAIST - 9 > 7 + Math.sqrt(Math.max(0, 20 - (middle - 6.5) ** 2)) * 0.9) return null;
    if (y === WAIST + 9) return '#fff3dc';
    if (y > WAIST + 15 && isWoven(x, y, 0.35)) return stripe % 2 ? '#d9c6a8' : '#8f2f40';
    return stripe % 2 ? '#fff0d8' : '#c8424a';
  });
  picture.stamp(PIE, 88, WAIST + 3);
  picture.stamp(PUMPKIN, 45, WAIST + 1);
  picture.stamp(APPLES, 121, WAIST + 2);
  picture.stamp(FLOWERS, 154, WAIST - 1);
  picture.stamp(PUMPKIN, 8, WAIST + 1);
  return picture;
}

const PENNANTS = ['#ffd45e', '#e8605a', '#5fb8c9', '#8fc65e', '#c97fd0'];
/** From one pole to the next, the rope hangs under its own weight. */
function drawGarland(picture: PixelGrid, tick: number, [from, to]: readonly [number, number], top: number) {
  const span = to - from;
  const ropeAt = (x: number) => top + Math.round(9 * (1 - ((2 * (x - from)) / span - 1) ** 2) + Math.sin(tick * 0.06 + x * 0.05) * 0.8);
  for (let x = from; x <= to; x += 1) picture.set(x, ropeAt(x), '#3a2440');
  for (let x = from + 5, index = 0; x < to - 3; x += 9, index += 1) {
    const y = ropeAt(x) + 1;
    const color = PENNANTS[index % PENNANTS.length];
    const lean = Math.sin(tick * 0.16 + index) > 0.4 ? 1 : 0;
    picture.rect(x - 2, y, 5, 1, color);
    picture.rect(x - 1 + lean, y + 1, 3, 2, color);
    picture.set(x + lean, y + 3, color);
  }
}

const ROCKETS = [[30, 13, 0, '#ffd45e'], [168, 10, 26, '#ff7fae'], [66, 8, 52, '#8fe0ff'], [134, 14, 70, '#b8f08a']] as const;
const SHOW = 96;

function drawFireworks(picture: PixelGrid, tick: number) {
  for (const [x, y, start, color] of ROCKETS) {
    const age = (((tick - start) % SHOW) + SHOW) % SHOW;
    if (age < 10) picture.rect(x, 50 - age * 4, 1, 4, '#ffe9b8');
    else if (age < 32) {
      const spread = Math.sqrt(age - 9) * 4.4;
      const isFading = age > 24;
      for (let ray = 0; ray < 16; ray += 1) {
        const angle = (ray / 16) * Math.PI * 2;
        for (const share of [1, 0.62]) {
          const [across, down] = [x + Math.cos(angle) * spread * share, y + Math.sin(angle) * spread * share * 0.86 + (age - 10) ** 2 * 0.012];
          if (!isFading || (ray + age) % 3) picture.set(Math.round(across), Math.round(down), share === 1 ? color : '#fff6dc');
        }
      }
    }
  }
}

const CONFETTI = Array.from({ length: 26 }, (_, index) => ({ x: (index * 53) % PARTY.width, start: (index * 29) % 110, color: PENNANTS[index % PENNANTS.length] }));

/** The day of the fair, once the lamps are lit. */
export const village: Place = {
  light: '#ffd9a0',
  far: '#4a2c58',
  backdrop,
  front,
  behind(picture, tick) {
    // Behind the roofs: only the sky takes them.
    const sky = new PixelGrid(PARTY.width, 58);
    drawFireworks(sky, tick);
    sky.pixels.forEach((spark, index) => {
      const [x, y] = [index % sky.width, Math.floor(index / sky.width)];
      const isRoof = HOUSES.some(({ left, width, eaves }) => x >= left - 4 && x < left + width + 4 && y > eaves - Math.round(width * 0.44) + (Math.abs(x - left - width / 2) / (width / 2 + 3)) * Math.round(width * 0.44) - 1);
      const isTower = Math.abs(x - CLOCK.x) < 10 && y > CLOCK.top - 13;
      if (spark && !isRoof && !isTower) picture.set(x, y, spark);
    });
    drawGarland(picture, tick, [-6, 82], 15);
    drawGarland(picture, tick + 20, [78, 124], 25);
    drawGarland(picture, tick + 9, [118, 206], 15);
  },
  among(picture, tick) {
    shine(picture, { x: 100, y: 58 }, 96, '#ffb86a', 0.16 + (tick % SHOW < 12 ? 0.04 : 0));
  },
  before(picture, tick) {
    CONFETTI.forEach(({ x, start, color }) => {
      const age = (tick + start) % 110;
      if (age < 80) {
        const across = Math.round(x + Math.sin(age * 0.16 + start) * 5);
        const below = picture.at(across, age + 6);
        picture.rect(across, age + 6, age % 6 < 3 ? 2 : 1, 1, below && age > 72 ? mix(below, rgb(color), 0.5) : color);
      }
    });
  },
};
