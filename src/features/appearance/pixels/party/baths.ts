import { isWoven } from '@/shared/utils/weave';
import { mix, rgb } from '../color';
import { INK } from '../layers';
import { PixelGrid } from '../PixelGrid';
import type { Look } from '../portrait';
import { drawRows } from '../rows';
import { pine } from '../scenes';
import { shine } from './light';
import {
  PARTY, SEATS, WAIST, type Place,
} from './place';

/** Where the water starts: up to the shoulders. */
const WATER = 60;
const LAMPS = [8, 191];

function backdrop() {
  const picture = new PixelGrid(PARTY.width, PARTY.height);
  picture.fade(0, 52, ['#251a4a', '#4a2f6d', '#8a4f82', '#d98a86', '#f7c79a']);
  picture.dots('#ffeede', [14, 6], [37, 11], [58, 4], [83, 9], [121, 5], [149, 10], [169, 4], [188, 8]);
  // One tall mountain, and its smaller sisters.
  for (let x = 0; x < PARTY.width; x += 1) {
    const height = Math.max(44 - Math.abs(x - 132) * 0.62, 26 - Math.abs(x - 40) * 0.5, 22 - Math.abs(x - 196) * 0.5) + Math.sin(x * 0.7) * 0.7;
    picture.fill(x, Math.round(54 - height), 1, 60, (column, y) => {
      const down = y - 54 + height;
      if (height > 24 && down < 9 + (column % 4) * 1.5) return column < 132 ? '#fdeef0' : '#c9b2d2';
      return column < 132 ? '#6b4a78' : '#503862';
    });
  }
  for (const [x, height] of [[22, 25], [36, 30], [52, 22], [146, 23], [163, 29], [178, 24]]) pine(picture, x, 58, height, '#2d4a5a', '#4d7a78');
  // Bamboo canes, tied with rope.
  picture.fill(0, 38, PARTY.width, 22, (x, y) => {
    if (x > 60 && x < 140) return null;
    if (x % 5 === 4) return '#5b3f34';
    if (y === 38) return '#e8c98a';
    if (y === 43 || y === 53) return '#7a5236';
    return x % 5 === 0 ? '#d3a868' : '#b98a50';
  });
  // The rocks around the pool.
  for (const [x, y, radius] of [[4, 57, 8], [19, 59, 7], [35, 58, 8], [51, 60, 6], [66, 58, 8], [83, 60, 7], [100, 58, 8], [117, 60, 7], [133, 58, 8], [149, 60, 7], [165, 58, 8], [181, 59, 7], [196, 57, 8]]) {
    picture.fill(x - radius, y - radius, radius * 2 + 1, radius * 2, (column, row) => {
      const away = Math.hypot((column - x) / radius, (row - y) / (radius * 0.72));
      if (away > 1) return null;
      if (away > 0.84) return INK;
      return row < y - radius * 0.3 ? '#a59cae' : '#7a7288';
    });
  }
  return picture;
}

const DEPTHS = ['#a5e2dc', '#7fcfca', '#66bfc0', '#53adb3', '#4399a6', '#368797'];
/** Darker and darker, in broad bands. */
function waterAt(x: number, y: number) {
  const depth = y - WATER;
  if (depth === 0) return '#e4fbf4';
  const band = Math.min(DEPTHS.length - 1, depth / 6.2);
  const [from, share] = [Math.floor(band), band % 1];
  // They only melt into each other where they meet.
  return DEPTHS[Math.min(DEPTHS.length - 1, share > 0.72 && isWoven(x, y, (share - 0.72) * 3.4) ? from + 1 : from)];
}

/** The water, and the stones of the near bank. */
function front() {
  const picture = new PixelGrid(PARTY.width, PARTY.height);
  picture.fill(0, WATER, PARTY.width, PARTY.height - WATER, waterAt);
  for (const [x, y, width] of [[41, 72, 9], [79, 81, 12], [118, 76, 8], [131, 88, 11], [60, 91, 10], [104, 93, 7], [155, 70, 8]]) picture.rect(x, y, width, 1, '#8fd6d0');
  for (const [x, y, radius] of [[5, 95, 11], [24, 98, 9], [168, 98, 9], [184, 95, 12], [199, 93, 10]]) {
    picture.fill(x - radius, y - radius, radius * 2 + 1, radius * 2, (column, row) => {
      const away = Math.hypot((column - x) / radius, (row - y) / (radius * 0.8));
      if (away > 1) return null;
      if (away > 0.88) return INK;
      return row < y - radius * 0.35 ? '#b3abbb' : '#827a90';
    });
  }
  return picture;
}

const DUCK = drawRows([
  '....ooo....',
  '...oyyyo...',
  '...oykyoo..',
  '...oyyyrro.',
  'oo.oyyyoo..',
  'oyoyyyyyo..',
  'oyydddyyyo.',
  '.oyyyyyyyo.',
  '..ooooooo..',
], {
  o: '#4a2f22', y: '#f0c458', d: '#c98f34', k: '#241a1e', r: '#e8743a',
});
/** Wrung out, folded in four, and laid on the head. */
const TOWEL = drawRows(['..oooooooooooo..', '.owwwwwwwwwwwwo.', 'owwwwwrwwrwwwwso', 'owwwwwwwwwwwwsso', '.oooooooooooooo.'], {
  o: '#6a6480', w: '#ffffff', s: '#d3d6e6', r: '#e8787a',
});
const MACAQUE = drawRows([
  '...wwwwww...',
  '..wwwwwwww..',
  '..obbbbbbo..',
  '.obboooobbo.',
  'obbrrrrrrbbo',
  'obrrkrrkrrbo',
  'obrrrrrrrrbo',
  '.obrrkkrrbo.',
  '..obrrrrbo..',
  '.obbbbbbbbo.',
  'obbbbbbbbbbo',
], {
  o: '#3a2a30', b: '#a58a78', r: '#e8907c', k: '#3a1a20', w: '#ffffff',
});

/** Where the top of the head is, hair and horns apart. */
function withTowel(character: PixelGrid) {
  const picture = character.map((pixel) => pixel);
  const crown = Array.from({ length: 24 }, (_, y) => y).find((y) => Array.from({ length: 8 }, (_, x) => character.at(20 + x, y)).every(Boolean)) ?? 6;
  picture.stamp(TOWEL, 16, Math.max(0, crown - 2));
  return picture;
}

/** Everybody in the same white bathrobe, without weapon or hat. */
const atTheBaths = (look: Look): Look => ({ ...look, hat: { ...look.hat, style: 'none' }, shirt: { style: 'tunic', color: '#f3f1e9' } });

const PUFFS = Array.from({ length: 15 }, (_, index) => ({ x: (index * 71) % PARTY.width, start: (index * 23) % 96, size: 7 + ((index * 5) % 6) }));

/** Steam goes up from the water, wider and thinner. */
function drawSteam(picture: PixelGrid, tick: number, isClose: boolean) {
  PUFFS.filter((_, index) => (index % 3 === 0) === isClose).forEach(({ x, start, size }) => {
    const age = (tick + start) % 96;
    const [centerX, centerY] = [x + Math.sin(age * 0.06 + start) * 7, WATER + (isClose ? 24 : 2) - age * 0.52];
    const reach = size * (0.7 + age / 96);
    const strength = Math.min(1, age / 14) * (1 - age / 96);
    picture.fill(Math.round(centerX - reach), Math.round(centerY - reach * 0.55), Math.round(reach * 2), Math.round(reach * 1.1), (column, y) => {
      const away = Math.hypot((column - centerX) / reach, (y - centerY) / (reach * 0.55));
      const below = picture.at(column, y);
      return below && away < 1 && isWoven(column, y, (1 - away) * strength * 1.1) ? mix(below, rgb('#fff4f0'), 0.42) : null;
    });
  });
}

const CROSSES_IN = 260;

/** A hot spring, high up, for whoever cannot take another step. */
export const baths: Place = {
  light: '#ffd2a8',
  far: '#5a3f6a',
  dress: atTheBaths,
  touch: withTowel,
  backdrop,
  front,
  behind(picture, tick) {
    LAMPS.forEach((x, index) => {
      shine(picture, { x, y: 36 }, 34 + (Math.floor((tick + index * 4) / 5) % 2), '#ffc46a', 0.4);
      picture.rect(x - 1, 42, 3, 18, '#4a2f2a');
      picture.rect(x - 5, 29, 11, 2, INK);
      picture.rect(x - 4, 31, 9, 10, INK);
      picture.rect(x - 3, 32, 7, 8, '#ffdf8e');
      picture.rect(x, 32, 1, 8, '#c98a45');
      picture.rect(x - 3, 36, 7, 1, '#c98a45');
      picture.rect(x - 5, 41, 11, 1, INK);
    });
    drawSteam(picture, tick, false);
  },
  before(picture, tick, crowd) {
    // A tray under each mug: it would not float for long.
    SEATS.slice(0, crowd).filter(({ isBehind }) => !isBehind).forEach(({ x }) => {
      picture.rect(x + 8, WAIST + 7, 14, 1, '#e8b878');
      picture.rect(x + 8, WAIST + 8, 14, 2, '#8a5540');
      picture.rect(x + 7, WAIST + 10, 16, 1, '#d3f5ee');
    });
    // Ripples, around whoever breathes.
    for (const [x, start] of [[28, 0], [64, 13], [100, 27], [136, 8], [172, 34]] as const) {
      const age = (tick + start) % 46;
      if (age < 30) {
        const reach = 12 + age * 0.5;
        for (const side of [-1, 1]) picture.fill(Math.round(x + side * reach) - 2, WATER + 6 + Math.round(age * 0.2), 5, 1, () => (age < 20 ? '#d3f5ee' : '#8fd6d0'));
      }
    }
    // This one never leaves before everybody else.
    const bob = Math.floor(tick / 9) % 2;
    picture.stamp(MACAQUE, 143, 77 + bob);
    picture.fill(141, 87 + bob, 16, 4, waterAt);
    picture.rect(140, 87 + bob, 18, 1, '#d3f5ee');
    // A wooden duck goes across, and has all its time.
    const duck = Math.round(-14 + ((tick % CROSSES_IN) / CROSSES_IN) * (PARTY.width + 30));
    const sway = Math.round(Math.sin(tick * 0.2));
    picture.stamp(DUCK, duck, 77 + sway);
    picture.rect(duck - 1, 86 + sway, 13, 1, '#d3f5ee');
    picture.rect(duck - 7, 85 + sway, 5, 1, '#a5e2dc');
    drawSteam(picture, tick, true);
  },
  bed: { left: 3, feet: 88 },
};
