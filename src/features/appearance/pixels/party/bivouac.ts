import { drawFlames } from '../camp';
import { mix, rgb } from '../color';
import { INK } from '../layers';
import { PixelGrid } from '../PixelGrid';
import { drawRows } from '../rows';
import { pine } from '../scenes';
import { shine } from './light';
import { PARTY, WAIST, type Place } from './place';

const FIRE = { x: 100, y: 91 };

/** Canvas on two poles, with a light left on inside. */
function drawTent(picture: PixelGrid, center: number, [lit, plain, dark]: readonly string[]) {
  picture.fill(center - 25, 27, 51, 38, (x, y) => {
    const down = y - 27;
    const across = x - center;
    const reach = down * 0.66;
    if (Math.abs(across) > reach) return null;
    if (Math.abs(across) > reach - 1.4) return INK;
    // The way in, where the light comes out.
    if (down > 11 && Math.abs(across) < (down - 11) * 0.34) return down < 16 ? '#8a4a2a' : '#f2a552';
    if (Math.abs(across) < (down - 9) * 0.38) return dark;
    if (Math.floor((across + down * 0.5 + 60) / 7) % 3 === 0) return dark;
    return across > 0 ? plain : lit;
  });
  picture.rect(center, 24, 1, 5, INK);
}

function backdrop() {
  const picture = new PixelGrid(PARTY.width, PARTY.height);
  picture.fade(0, 60, ['#080c26', '#10183f', '#1f2a5c', '#39407a']);
  picture.dots('#dfe6ff', [9, 7], [23, 15], [38, 5], [57, 11], [71, 4], [86, 14], [104, 6], [121, 12], [143, 5], [160, 14], [177, 7], [193, 12], [66, 21], [132, 22]);
  picture.dots('#7f8ac8', [15, 21], [31, 10], [48, 18], [79, 8], [95, 21], [113, 17], [128, 4], [151, 10], [169, 20], [186, 4]);
  picture.glow(126, 13, 15, '#a9b8f0', 0.5);
  picture.fill(119, 6, 15, 15, (x, y) => (Math.hypot(x - 126, y - 13) < 6 && Math.hypot(x - 123, y - 11) > 5 ? '#f4efcf' : null));
  for (const [x, height] of [[3, 30], [17, 24], [33, 32], [52, 25], [68, 31], [84, 24], [99, 28], [115, 23], [131, 31], [148, 25], [163, 32], [181, 26], [197, 31]]) pine(picture, x, 62, height, '#1a2c4c', '#23395e');
  for (const [x, height] of [[-3, 46], [203, 48]]) pine(picture, x, 66, height, '#0e1a30', '#172a44');
  picture.fade(58, PARTY.height, ['#27424a', '#1d2f3a', '#141f2b']);
  drawTent(picture, 27, ['#b8894f', '#8f6539', '#6a472c']);
  drawTent(picture, 173, ['#6f8f8a', '#4d6b6d', '#36504f']);
  return picture;
}

/** The trunk that serves as a table and as a bench. */
function front() {
  const picture = new PixelGrid(PARTY.width, PARTY.height);
  picture.fade(WAIST + 9, PARTY.height, ['#27424a', '#223a3f', '#182731']);
  picture.fill(0, 0, PARTY.width, WAIST + 9, () => null);
  picture.fill(5, WAIST, 190, 11, (x, y) => {
    const down = y - WAIST;
    if (down === 0 || down === 10) return x < 7 || x > 192 ? null : INK;
    if (x === 5 || x === 194) return INK;
    // Rings on the side that was sawn.
    if (x > 183) return Math.floor(Math.hypot(x - 189, (y - WAIST - 5) * 1.1)) % 2 ? '#d9a56c' : '#b9804f';
    if ((x * 3 + down * 23) % 37 < 4) return '#4d2f28';
    if (down < 3) return '#9a6a4a';
    return down < 7 ? '#7a4d38' : '#5c382d';
  });
  for (const [x, length] of [[24, 7], [71, 5], [118, 8], [151, 6]]) picture.rect(x, WAIST + 1, length, 2, '#5f9a52');
  for (let x = 2; x < PARTY.width; x += 6) {
    picture.set(x, 79 + (x % 5), '#3f6a5c');
    picture.set(x + 3, 88 + (x % 7), '#35584f');
  }
  // Stones around the fire, and the wood that feeds it.
  for (const across of [-17, -12, -6, 0, 6, 12]) {
    picture.rect(FIRE.x + across, FIRE.y + 1, 5, 3, '#5a5f73');
    picture.rect(FIRE.x + across, FIRE.y + 1, 4, 1, '#9298aa');
  }
  picture.rect(FIRE.x - 13, FIRE.y - 2, 26, 3, INK);
  picture.rect(FIRE.x - 12, FIRE.y - 2, 24, 2, '#7a4a33');
  return picture;
}

const OWL = drawRows(['o...o', 'ooooo', 'oyoyo', 'obnbo', 'obbbo', '.obo.'], {
  o: '#4a3a4a', y: '#ffd45e', b: '#8f7568', n: '#e8943a',
});
const OWL_BLINKS = drawRows(['o...o', 'ooooo', 'ooooo', 'obnbo', 'obbbo', '.obo.'], { o: '#4a3a4a', b: '#8f7568', n: '#e8943a' });

/** Around the fire, for a night when the inn was too far. */
export const bivouac: Place = {
  light: '#ffb25e',
  far: '#141c3c',
  backdrop,
  front,
  behind(picture, tick) {
    picture.stamp(tick % 47 < 3 || tick % 47 === 6 ? OWL_BLINKS : OWL, 171, 19);
    // Fireflies.
    for (const [x, y, start] of [[56, 40, 0], [88, 27, 17], [111, 44, 31], [147, 36, 46], [12, 34, 8], [189, 41, 25]] as const) {
      const now = (tick + start) % 60;
      if (now < 34) picture.set(x + Math.round(Math.sin((tick + start) * 0.11) * 5), y + Math.round(Math.cos((tick + start) * 0.08) * 3), now < 6 || now > 28 ? '#8a9a4a' : '#e9ff8a');
    }
  },
  among(picture, tick) {
    // The fire lights them all, from below.
    shine(picture, { x: FIRE.x, y: FIRE.y - 6 }, 88 + [0, 3, 1, 4][tick % 4], '#ff9a45', 0.4);
  },
  before(picture, tick) {
    picture.fill(FIRE.x - 60, WAIST, 120, PARTY.height - WAIST, (x, y) => {
      const below = picture.at(x, y);
      const share = 1 - Math.hypot((x - FIRE.x) / 60, (y - FIRE.y) / 26);
      return below && share > 0 ? mix(below, rgb('#ff9a45'), Math.floor(share * 6) * 0.07) : null;
    });
    drawFlames(picture, tick, { x: FIRE.x - 5, y: FIRE.y - 1 }, 0.72);
    drawFlames(picture, tick + 2, { x: FIRE.x + 5, y: FIRE.y - 1 }, 0.82);
    drawFlames(picture, tick + 1, { x: FIRE.x, y: FIRE.y }, 1.08);
    for (const [across, start] of [[-6, 0], [5, 6], [0, 11], [9, 15]]) {
      const age = (tick + start) % 19;
      if (age < 14) picture.set(FIRE.x + across + Math.round(Math.sin(age * 0.8) * 2), FIRE.y - 18 - age * 2, age < 8 ? '#ffd45e' : '#d8652c');
    }
  },
  bed: { left: 128, feet: 93 },
};
