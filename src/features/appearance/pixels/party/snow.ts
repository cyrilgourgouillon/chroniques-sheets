import { isWoven } from '@/shared/utils/weave';
import { mix, rgb } from '../color';
import { INK } from '../layers';
import { PixelGrid } from '../PixelGrid';
import { drawRows } from '../rows';
import { pine } from '../scenes';
import { shine } from './light';
import { PARTY, WAIST, type Place } from './place';

const HUT = { left: 6, top: 30 };

/** A log hut under the snow, where somebody has kept the fire going. */
function drawHut(picture: PixelGrid) {
  const { left, top } = HUT;
  picture.rect(left + 31, top - 9, 7, 14, '#5b4a5c');
  picture.rect(left + 30, top - 11, 9, 3, '#f4f9ff');
  picture.fill(left + 3, top + 10, 42, 30, (x, y) => {
    const log = (y - top - 10) % 5;
    if (log === 4) return '#4a2c30';
    return log === 0 ? '#a5694a' : '#7d4a3a';
  });
  picture.rect(left + 10, top + 17, 12, 11, '#4a2c30');
  picture.rect(left + 11, top + 18, 10, 9, '#ffcf6e');
  picture.rect(left + 15, top + 18, 2, 9, '#7d4a3a');
  picture.rect(left + 11, top + 22, 10, 1, '#7d4a3a');
  picture.rect(left + 10, top + 28, 12, 2, '#f4f9ff');
  // The roof, and what lies on it.
  picture.fill(left - 3, top - 5, 54, 16, (x, y) => {
    const reach = 10 + (y - top + 5) * 1.35;
    const across = Math.abs(x - left - 24);
    if (across > reach + 1) return null;
    if (y > top + 7) return y > top + 9 ? '#6d86b8' : '#c4d5ec';
    return x < left + 20 && isWoven(x, y, 0.3) ? '#dbe7f7' : '#f4f9ff';
  });
  for (const x of [left + 1, left + 9, left + 28, left + 41]) picture.rect(x, top + 11, 1, 3 + (x % 3), '#e8f2ff');
}

function backdrop() {
  const picture = new PixelGrid(PARTY.width, PARTY.height);
  picture.fade(0, 58, ['#2a3768', '#4b629c', '#89a6d2', '#d3dff2', '#f6e7e4']);
  picture.dots('#e8efff', [18, 7], [44, 4], [71, 11], [96, 5], [123, 9], [150, 4], [171, 12], [190, 6]);
  // Far mountains.
  for (let x = 0; x < PARTY.width; x += 1) {
    const top = 34 - Math.round(12 * Math.abs(Math.sin(x * 0.036 + 0.9)) + 5 * Math.abs(Math.sin(x * 0.11 + 2)));
    picture.fill(x, top, 1, 60 - top, (column, y) => (y - top < 5 + (column % 3) || isWoven(column, y, 0.35) ? '#e6eefb' : '#a9bcdc'));
  }
  for (const [x, height] of [[62, 22], [77, 27], [92, 20], [109, 24], [124, 19], [140, 26], [196, 25]]) pine(picture, x, 60, height, '#5a7fa0', '#dfeafa');
  for (const [x, height] of [[156, 38], [173, 45], [189, 36]]) pine(picture, x, 64, height, '#2f5a70', '#f4f9ff');
  pine(picture, 57, 63, 33, '#2f5a70', '#f4f9ff');
  picture.rect(0, 58, PARTY.width, PARTY.height - 58, '#e3ecf9');
  drawHut(picture);
  return picture;
}

const SNOWMAN = drawRows([
  '...kkkkk....',
  '...kkkkk....',
  '..rrrrrrr...',
  '..kkkkkkkk..',
  '...owwwwo...',
  '..owwwwwwo..',
  '..owkwwkwo..',
  '..owwnnnnn..',
  '..owkwwkwo..',
  '...owkkwo...',
  '..grrrrrrg..',
  '.owwrwwwwwo.',
  'owwwrwkwwwwo',
  'owwwwwwwwwwo',
  'owwwwwkwwwso',
  'owwwwwwwwsso',
  '.owwwwkwsso.',
  '..oosssooo..',
], {
  k: '#2b2f45', r: '#d0474a', g: '#a8353f', w: '#ffffff', s: '#cddcf0', o: '#8fa8cc', n: '#f08a3c',
});

/** A bank of it, up to the waist. */
function front() {
  const picture = new PixelGrid(PARTY.width, PARTY.height);
  const topAt = (x: number) => WAIST + Math.round(Math.sin(x * 0.07) * 1.4 + Math.sin(x * 0.19 + 1) * 0.9);
  picture.fill(0, WAIST - 3, PARTY.width, PARTY.height - WAIST + 3, (x, y) => {
    const depth = y - topAt(x);
    if (depth < 0) return null;
    if (depth < 2) return '#ffffff';
    const fold = Math.sin(x * 0.05 + y * 0.32) + Math.sin(x * 0.11 - y * 0.2);
    if (depth < 5) return isWoven(x, y, 1 - (depth - 1) / 4) ? '#ffffff' : '#edf3fd';
    if (fold > 1.1) return '#cbdaf0';
    return fold > 0.85 && isWoven(x, y, 0.5) ? '#cbdaf0' : '#e4edfa';
  });
  // Somebody walked here.
  for (const [x, y] of [[36, 84], [44, 88], [54, 84], [62, 89], [74, 85]]) {
    picture.rect(x, y, 4, 2, '#a9c0e0');
    picture.rect(x, y + 2, 4, 1, '#ffffff');
  }
  picture.stamp(SNOWMAN, 180, 73);
  return picture;
}

/** Each flake has its own pace. The closest ones are the largest. */
const FLAKES = Array.from({ length: 74 }, (_, index) => ({
  x: (index * 67) % PARTY.width, y: (index * 41) % PARTY.height, pace: 0.55 + ((index * 7) % 5) * 0.17, sway: index * 1.3, isClose: index % 6 === 0,
}));

function drawFlakes(picture: PixelGrid, tick: number, areClose: boolean) {
  FLAKES.filter(({ isClose }) => isClose === areClose).forEach(({
    x, y, pace, sway,
  }) => {
    const down = Math.round((y + tick * pace * (areClose ? 1.7 : 1)) % PARTY.height);
    const across = Math.round(x + Math.sin(tick * 0.07 + sway) * 4 + PARTY.width) % PARTY.width;
    if (areClose) picture.rect(across, down, 2, 2, '#ffffff');
    else picture.set(across, down, '#f2f7ff');
  });
}

/** It has been falling for a while: there is some on every head. */
function settle(character: PixelGrid) {
  const picture = character.map((pixel) => pixel);
  for (let x = 9; x < 39; x += 1) {
    const top = Array.from({ length: 26 }, (_, y) => y).find((y) => character.at(x, y));
    if (top !== undefined) {
      const isEdge = !character.at(x - 2, top + 1) || !character.at(x + 2, top + 1);
      picture.rect(x, Math.max(0, top - (isEdge ? 0 : 1)), 1, isEdge ? 1 : 2, '#ffffff');
      if (!isEdge && isWoven(x, top, 0.5)) picture.set(x, top + 1, '#dbe7f7');
    }
  }
  return picture;
}

/** The white cloud of a warm breath. */
function drawBreath(picture: PixelGrid, tick: number) {
  for (const [x, start] of [[108, 0], [72, 19], [144, 37], [36, 52], [180, 68]] as const) {
    const age = (tick + start) % 84;
    if (age < 12) {
      picture.fill(x + Math.floor(age / 2), 51 - Math.floor(age / 4), 5, 3, (column, y) => {
        const below = picture.at(column, y);
        return below && isWoven(column, y, 0.75 - age * 0.05) ? mix(below, rgb('#ffffff'), 0.6) : null;
      });
    }
  }
}

/** A winter evening, up to the waist in it. */
export const snow: Place = {
  light: '#e6efff',
  far: '#8fa6cc',
  touch: settle,
  backdrop,
  front,
  behind(picture, tick) {
    shine(picture, { x: HUT.left + 16, y: HUT.top + 22 }, 26, '#ffc46a', 0.42);
    // The smoke of the chimney.
    for (const start of [0, 9, 18, 27]) {
      const age = (tick + start) % 36;
      const size = 2 + Math.floor(age / 9);
      picture.fill(HUT.left + 33 + Math.round(Math.sin(age * 0.22) * 3), HUT.top - 14 - Math.round(age * 0.5), size, size, (x, y) => {
        const below = picture.at(x, y);
        return below && mix(below, rgb('#f0f3fb'), 0.6 - age * 0.014);
      });
    }
    drawFlakes(picture, tick, false);
  },
  before(picture, tick) {
    drawBreath(picture, tick);
    drawFlakes(picture, tick, true);
    // A coal eye that winks, for who looks long enough.
    if (tick % 140 > 134) picture.rect(188, 79, 1, 1, INK);
  },
};
