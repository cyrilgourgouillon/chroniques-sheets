import {
  mix, rgb, shaded, type PixelGrid,
} from '@chroniques/common/pixels';
import { INK } from '@chroniques/common/pixels';
import type { Look } from '@chroniques/portrait';
import { MUG } from './tableware';

/** How long a toast lasts, and when the mugs meet. */
export const TOAST_FOR = 26;
const RISES = 5;
export const CLINKS = 6;
const LOWERS = 20;

/** From 0, on the table, to 1, as high as the arm goes. */
export function heightOf(since: number) {
  if (since < 0 || since >= TOAST_FOR) return 0;
  if (since < RISES) return since / RISES;
  return since < LOWERS ? 1 : 1 - (since - LOWERS) / (TOAST_FOR - LOWERS);
}

type Point = readonly [x: number, y: number];

/** How far a point is from the middle of a limb. */
function awayFrom([x, y]: Point, [fromX, fromY]: Point, [toX, toY]: Point) {
  const [across, down] = [toX - fromX, toY - fromY];
  const share = Math.max(0, Math.min(1, ((x - fromX) * across + (y - fromY) * down) / (across * across + down * down || 1)));
  return Math.hypot(x - fromX - across * share, y - fromY - down * share);
}

/** The handle on the side of who holds it. */
const HELD_MUG = MUG.mirrored();
/** The first row of the shoulders in the drawing of a character. */
export const SHOULDERS = 31;

/** The elbow leaves the side, the forearm leans outward, and the hand holds the handle at the height of the cheek. `top` is that of the mug. */
export function drawRaisedMug(picture: PixelGrid, { skin, shirt }: Look, center: number, { shoulders, top }: { shoulders: number; top: number }) {
  const [sleeve, cuff] = [shirt.color, shaded(shirt.color)];
  const [shoulder, elbow, hand]: Point[] = [[center + 9, shoulders + 2], [center + 13, shoulders + 6], [center + 16, Math.min(top + 5, shoulders + 4)]];
  picture.fill(center + 5, hand[1] - 3, 16, elbow[1] - hand[1] + 8, (x, y) => {
    const [upper, lower] = [awayFrom([x, y], shoulder, elbow), awayFrom([x, y], elbow, hand)];
    const away = Math.min(upper, lower);
    if (away > 3.2) return null;
    if (away > 2.2) return INK;
    if (y < hand[1] + 2) return x > hand[0] ? skin : mix(rgb(skin), rgb(shaded(skin)), 0.3);
    if (y === hand[1] + 2) return cuff;
    return upper > lower && x > elbow[0] + 1 ? sleeve : mix(rgb(sleeve), rgb(cuff), 0.35);
  });
  picture.stamp(HELD_MUG, center + 15, top);
  // The fingers, around the handle.
  picture.rect(center + 14, top + 3, 4, 4, INK);
  picture.rect(center + 15, top + 3, 3, 3, skin);
  picture.rect(center + 15, top + 5, 3, 1, mix(rgb(skin), rgb(shaded(skin)), 0.45));
}

/** Froth jumps out when the mugs meet. */
export function drawFroth(picture: PixelGrid, x: number, y: number, age: number) {
  if (age < 0 || age > 8) return;
  for (const [across, up] of [[-1.1, 1.5], [-0.4, 2], [0.5, 1.9], [1.2, 1.4]]) {
    picture.set(Math.round(x + across * age), Math.round(y - up * age + age * age * 0.22), age < 6 ? '#ffffff' : '#f3dfb0');
  }
}
