import { isWoven } from '@/shared/utils/weave';
import { mix, rgb } from '../color';
import { INK } from '../layers';
import { PixelGrid } from '../PixelGrid';
import { drawRows } from '../rows';
import { PARTY, WAIST, type Place } from './place';

const RADIUS = 9;

/** The sunset is on every side at once: the sky is only dark overhead. */
function backdrop() {
  const picture = new PixelGrid(PARTY.width, PARTY.height);
  picture.fade(0, 62, ['#070a1c', '#0d1230', '#1b2150', '#4a3a70', '#c9705e', '#ffc27a']);
  picture.dots('#eef2ff', [16, 9], [41, 5], [63, 16], [137, 7], [158, 18], [187, 29], [29, 22], [120, 25], [77, 6], [8, 27]);
  picture.dots('#9aa6e0', [24, 15], [52, 10], [70, 26], [129, 15], [147, 27], [172, 9], [194, 14], [46, 24]);
  // The first planets out.
  picture.rect(56, 19, 2, 2, '#fff3d0');
  picture.rect(151, 12, 2, 2, '#ffe0c0');
  for (let x = 0; x < PARTY.width; x += 1) {
    const [far, near] = [52 - Math.round(4 * Math.sin(x * 0.045) + 2 * Math.sin(x * 0.13 + 2)), 60 - Math.round(3 * Math.sin(x * 0.035 + 1.4) + Math.sin(x * 0.17))];
    picture.rect(x, far, 1, 50, '#4a3358');
    picture.rect(x, near, 1, 40, '#262448');
  }
  return picture;
}

/** The sun behind the moon, then the light around it, which breathes. */
function drawSun(picture: PixelGrid, tick: number, centerX: number, centerY: number) {
  const reach = 25;
  const [white, blue] = [rgb('#f7f4ff'), rgb('#8fa6f0')];
  picture.fill(centerX - reach, Math.max(0, centerY - reach), reach * 2 + 1, reach * 2 + 1, (x, y) => {
    const [across, down] = [x - centerX, y - centerY];
    const away = Math.hypot(across, down);
    if (away < RADIUS) return '#04050c';
    if (away < RADIUS + 1.2) return '#fffdf4';
    const below = picture.at(x, y);
    if (!below) return null;
    // Long plumes on both sides, short ones at the poles.
    const angle = Math.atan2(down, across);
    const plume = 0.62 + 0.38 * Math.cos(angle * 2 + 0.5) + 0.16 * Math.sin(angle * 7 + tick * 0.05) + 0.1 * Math.sin(angle * 13 - tick * 0.03);
    const share = 1 - (away - RADIUS) / ((reach - RADIUS) * plume);
    if (share <= 0) return null;
    return mix(below, share > 0.55 ? white : blue, Math.min(0.92, share * 0.95));
  });
  // The last bead of sunlight, then the first one.
  const now = tick % 150;
  if (now < 12 || now > 138) {
    const age = now < 12 ? 12 - now : now - 138;
    const [x, y] = now < 12 ? [centerX + 7, centerY - 6] : [centerX - 7, centerY - 6];
    const glare = Math.ceil(age / 3);
    picture.fill(x - 7, y - 7, 15, 15, (column, row) => {
      const [across, down] = [Math.abs(column - x), Math.abs(row - y)];
      return Math.hypot(across, down) < glare || (across * down === 0 && across + down < glare * 2) ? '#ffffff' : null;
    });
  }
}

const SUNFLOWER = drawRows([
  '..y.y.y..',
  '.yYyYyYy.',
  'yYbbbbbYy',
  'yybdbdbyy',
  'yYbbbbbYy',
  '.yYyYyYy.',
  '..y.y.y..',
  '....g....',
  '..g.g....',
  '...gg.g..',
  '....gg...',
  '....g....',
  '....g....',
  '....g....',
], {
  y: '#f0b030', Y: '#ffd45e', b: '#5f3a2a', d: '#3a221a', g: '#4d7a48',
});
/** Night has come: she went to bed. */
const HEN = drawRows([
  '...rr........',
  '..rrro.......',
  '.owwwwo......',
  '.owoowwo...oo',
  'yywwwwwwooowo',
  '.rowwwwwwwwwo',
  '..owwwsssswwo',
  '..owwssssswo.',
  '...oowwwwoo..',
  '.....oooo....',
], {
  o: '#4a3a4a', w: '#f3ead8', s: '#cdbda8', r: '#d8483f', y: '#f0a030',
});
const BASKET = drawRows([
  '...ooooooo...',
  '..ob.....bo..',
  '.ob.......bo.',
  'ooooooooooooo',
  'obhbhbhbhbhbo',
  'ohbhbhbhbhbho',
  'obhbhbhbhbhbo',
  '.ooooooooooo.',
], { o: '#4a2f22', b: '#a8743c', h: '#d3a05a' });

/** The top of a hill, a blanket, and enough to eat until the light comes back. */
function front() {
  const picture = new PixelGrid(PARTY.width, PARTY.height);
  const topAt = (x: number) => WAIST + Math.round(((x - 99.5) / 99.5) ** 2 * 2);
  picture.fill(0, WAIST - 1, PARTY.width, PARTY.height - WAIST + 1, (x, y) => {
    const depth = y - topAt(x);
    if (depth < 0) return null;
    if (depth === 0) return '#7fa886';
    if ((x * 5 + y * 3) % 23 === 0) return '#6f9a7a';
    return isWoven(x, y, depth / 32) ? '#24404a' : '#35585a';
  });
  // The blanket, in perspective.
  picture.fill(42, 72, 116, 19, (x, y) => {
    const spread = 44 + (y - 72) * 0.75;
    const across = Math.abs(x - 99.5);
    if (across > spread) return null;
    if (across > spread - 2 || y === 72 || y > 89) return '#c9a86a';
    return y % 6 === 3 ? '#a8505f' : '#7f3a52';
  });
  picture.stamp(BASKET, 92, 76);
  for (const [x, y] of [[4, 73], [15, 77], [183, 74]]) picture.stamp(SUNFLOWER, x, y);
  picture.stamp(HEN, 165, 82);
  return picture;
}

const FRAMES = ['#f4f1ff', '#ffd45e', '#ff9a8a', '#9fe0c8', '#b8c4ff'];

/** Cardboard glasses, without which nobody should look up. */
function withGlasses(character: PixelGrid) {
  const picture = character.map((pixel) => pixel);
  // A colour each, whoever they are.
  const shade = character.at(24, 24) ?? [0, 0, 0];
  const frame = FRAMES[(shade[0] + shade[1] * 2 + shade[2] * 3) % FRAMES.length];
  picture.rect(13, 13, 22, 7, INK);
  picture.rect(14, 14, 20, 5, frame);
  for (const left of [15, 26]) {
    picture.rect(left, 15, 7, 3, '#0a0d20');
    // The ring of light, in a corner of each.
    picture.dots('#eef0ff', [left + 4, 15], [left + 5, 15], [left + 5, 16]);
  }
  return picture;
}

/** For a few minutes, everybody looks the same way. */
export const totality: Place = {
  light: '#dfe4ff',
  far: '#1b1f48',
  touch: withGlasses,
  backdrop,
  front,
  behind(picture, tick, crowd) {
    // Too many heads in the middle: it is seen beside them.
    drawSun(picture, tick, crowd > 6 ? 183 : 100, crowd > 6 ? 13 : 14);
  },
  before(picture, tick) {
    // She snores a little.
    const age = tick % 30;
    if (age < 18) {
      const [x, y] = [163 - Math.floor(age / 3), 78 - Math.floor(age / 2)];
      picture.fill(x, y, 3, 3, (column, row) => (row !== y + 1 || column === x + 1 ? '#c3cbf5' : null));
    }
    // Fireflies that did not check the time.
    for (const [x, y, start] of [[30, 70, 0], [61, 78, 21], [140, 74, 37], [176, 70, 12], [118, 90, 44]] as const) {
      const now = (tick + start) % 58;
      if (now < 32) picture.set(x + Math.round(Math.sin((tick + start) * 0.1) * 5), y + Math.round(Math.cos((tick + start) * 0.07) * 3), now < 5 || now > 27 ? '#7a8a5a' : '#eaff9a');
    }
  },
  bed: { left: 48, feet: 88 },
};
