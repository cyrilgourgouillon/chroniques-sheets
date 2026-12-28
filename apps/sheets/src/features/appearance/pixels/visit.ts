import { PixelGrid } from '@chroniques/dice-3d/pixels';
import {
  catWalking, curledCat, purringCat, satCat, type CatLook,
} from './cat';
import { INK } from './layers';
import { heart } from './portrait';

/** Room for the cat, and for the hearts above it. */
export const VISIT = { width: 24, height: 34 };
/** How many pixels of the drawing it covers from one picture to the next. */
export const STROLL = 2;
export const FLIGHT = 5;
export const PURRS_FOR = 24;
/** Nobody has moved for a while: it settles for good. */
const CURLS_UP_AFTER = 70;

export type Doing = 'coming' | 'sitting' | 'purring' | 'leaving';

const HOME = { width: 96, height: 34 };

/** By a window, on a cushion. `stroked` counts the pictures since the last caress. */
export function drawAtHome(cat: CatLook, tick: number, stroked: number) {
  const picture = new PixelGrid(HOME.width, HOME.height);
  picture.fade(0, 25, ['#5b3a4e', '#74485a', '#8a5662']);
  // Boards, then the window and its evening.
  for (let x = 7; x < HOME.width; x += 16) picture.rect(x, 0, 1, 25, '#64404f');
  picture.rect(8, 3, 22, 16, INK);
  picture.fill(9, 4, 20, 14, (x, y) => (y < 9 ? '#f4a868' : '#f7cf86'));
  picture.fill(9, 4, 20, 14, (x, y) => (Math.hypot(x - 19, y - 17) < 5 ? '#fff0b8' : null));
  picture.rect(18, 4, 1, 14, INK);
  picture.rect(9, 10, 20, 1, INK);
  picture.fade(25, HOME.height, ['#a36a48', '#87543c']);
  picture.rect(0, 25, HOME.width, 1, '#c08a5c');
  // The cushion.
  picture.fill(29, 26, 38, 8, (x, y) => {
    const distance = Math.hypot((x - 47.5) / 19, (y - 30) / 4);
    if (distance > 1) return null;
    if (distance > 0.84) return INK;
    return y < 29 ? '#d9566a' : '#b03b55';
  });
  const isPurring = stroked < PURRS_FOR;
  const pose = isPurring ? purringCat(cat, tick) : satCat(cat, tick);
  const left = 42;
  picture.stamp(pose, left, 30 - pose.height);
  if (isPurring) {
    for (const [x, start] of [[-4, 0], [13, 5], [5, 10]]) {
      const age = stroked - start;
      if (age >= 0 && age < 12) heart(picture, left + x + (Math.floor(age / 3) % 2), 12 - age);
    }
  }
  return picture;
}

/** One cat, sitting, on nothing at all. */
export const sitting = (cat: CatLook) => satCat(cat, 0);

/** The cat on its own, on the edge it walks along. `since` counts the pictures since it began what it does. */
export function drawVisit(cat: CatLook, doing: Doing, since: number) {
  const picture = new PixelGrid(VISIT.width, VISIT.height);
  const stand = (pose: PixelGrid) => picture.stamp(pose, Math.floor((VISIT.width - pose.width) / 2), VISIT.height - pose.height);
  if (doing === 'coming') stand(catWalking(cat, since));
  if (doing === 'leaving') stand(catWalking(cat, since).mirrored());
  if (doing === 'sitting') stand((since < CURLS_UP_AFTER ? satCat : curledCat)(cat, since));
  if (doing === 'purring') {
    stand(purringCat(cat, since));
    for (const [x, start] of [[3, 0], [15, 5], [8, 10]]) {
      const age = since - start;
      if (age >= 0 && age < 12) heart(picture, x + (Math.floor(age / 3) % 2), 13 - age);
    }
  }
  return picture;
}
