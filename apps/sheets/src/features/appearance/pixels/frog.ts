import type { Pose } from '@chroniques/portrait';
import { PixelGrid, drawRows, INK } from '@chroniques/common/pixels';

const COLORS = {
  o: INK, g: '#63b04a', d: '#3f8a3c', l: '#d5eb9a', w: '#fffdf0', k: '#1c1a24', m: '#2f6b34', y: '#ffd451',
};
const TOP = [
  '.....ooo..y..y..ooo.....',
  '....ogggo.yyyy.ogggo....',
];
const OPEN = [
  '...ogwwkgoyyyyogwwkgo...',
  '...ogwwkgoooooogwwkgo...',
];
const SHUT = [
  '...ogggggoyyyyogggggo...',
  '...ogkkkgoooooogkkkgo...',
];
const REST = [
  '...oggggggggggggggggo...',
  '..oggggggggggggggggggo..',
  '..ogdggggggggggggggdgo..',
  '..oglmmmmmmmmmmmmmmlgo..',
  '..ogllllllllllllllllgo..',
  '...ogllllllllllllllgo...',
  '.ooogglllllllllllgggooo.',
  'oggoogglllllllllggoogggo',
  'ogggogggllllllllgggogggo',
  'oggggogggggggggggogggggo',
  'ogggooggoggggggoggoogggo',
  '.ooo.ooo.oooooo.ooo.ooo.',
];
const [AWAKE, BLINKING] = [OPEN, SHUT].map((eyes) => drawRows([...TOP, ...eyes, ...REST], COLORS));

/** A spell gone wrong. In pictures: the smoke, the frog, then the smoke again. */
export const FROG_LASTS = 78;
const SMOKE_CLEARS = 6;
const APPEARS = 3;

/** Whether somebody else stands in the place of the character. */
const isFrog = (at: number) => at >= APPEARS && at < FROG_LASTS - APPEARS;

/** It croaks from time to time, and jumps on the spot. */
function drawFrog(at: number) {
  const picture = new PixelGrid(48, 56);
  const jump = [0, 3, 5, 5, 3][at % 26] ?? 0;
  picture.stamp(at % 17 === 9 ? BLINKING : AWAKE, 12, 38 - jump);
  if (at % 26 > 12 && at % 26 < 18) picture.fill(17, 46, 14, 5, (x, y) => (Math.hypot((x - 23.5) / 7, (y - 48) / 2.6) < 1 ? '#eef7c0' : null));
  return picture;
}

const PUFFS = [[24, 40, 9], [15, 44, 7], [33, 43, 7], [19, 31, 6], [30, 30, 6], [24, 22, 5]] as const;

/** Around the change, at the beginning and at the end. */
function drawPuff(picture: PixelGrid, at: number) {
  const age = Math.min(at, Math.max(0, FROG_LASTS - 1 - at));
  if (age >= SMOKE_CLEARS || at >= FROG_LASTS) return;
  const size = [0.7, 1.1, 1.3, 1.2, 0.9, 0.5][age];
  for (const [x, y, radius] of PUFFS) {
    const reach = radius * size;
    const top = y - age;
    picture.fill(Math.floor(x - reach), Math.floor(top - reach), Math.ceil(reach * 2) + 1, Math.ceil(reach * 2) + 1, (column, row) => {
      const distance = Math.hypot(column - x, row - top) / reach;
      if (distance > 1 || (age > 3 && (column + row) % 2)) return null;
      if (row - top > reach * 0.3) return '#b7a3dc';
      return distance > 0.8 ? '#cdbcf0' : '#f3ecff';
    });
  }
}

/** The spell at this moment: who stands there, and the smoke around them. */
export const spellAt = (at: number): NonNullable<Pose['disguise']> => ({ instead: isFrog(at) ? drawFrog(at) : null, cover: (picture) => drawPuff(picture, at) });
