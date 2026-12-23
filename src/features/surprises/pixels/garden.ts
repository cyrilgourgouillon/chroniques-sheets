import { drawBush } from '@/features/appearance/pixels/bush';
import { drawDog } from '@/features/appearance/pixels/dog';
import { INK } from '@/features/appearance/pixels/layers';
import type { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { heart } from '@/features/appearance/pixels/portrait';
import { drawRows } from '@/features/appearance/pixels/rows';
import { painted, STRIP } from './strip';

const LAWN = 31;
const FEET = 38;
const DEN = 106;
const PLACE = 46;
const PACE = 3;
const PEEPS = 5;
/** From here on, it waits for the ball. */
export const DOG_SITS = PEEPS + Math.ceil((DEN - PLACE) / PACE);

/** The ball flies over it, it turns round, runs, takes it, comes back, and lays it down. */
const [SEES, RUNS, TAKES] = [2, 5, 14];
const FALLS = 90;
const BACK = TAKES + Math.ceil((FALLS - 22 - PLACE) / PACE);
export const FETCH_LASTS = BACK + 16;

const BALL = drawRows(['.oo.', 'oRro', 'orro', '.oo.'], { o: INK, r: '#e0405a', R: '#ff9a8a' });

/** The back of a garden, on a fine morning. */
const morning = painted((picture) => {
  picture.fade(0, LAWN, ['#6db8ea', '#9ad4f2', '#c9ecf0', '#f3f3dc']);
  for (const [left, top, width] of [[14, 7, 20], [62, 4, 26], [112, 9, 18]] as const) {
    picture.fill(left, top - 4, width, 8, (x, y) => {
      const across = Math.abs(x - left - width / 2) / (width / 2);
      const isIn = y > top ? across < 1 && y < top + 3 : Math.hypot((x - left - width * 0.42) / (width * 0.3), (y - top - 1) / 4.6) < 1;
      if (!isIn) return null;
      return y === top + 2 ? '#dbe9f4' : '#ffffff';
    });
  }
  picture.fill(0, 14, STRIP.width, LAWN - 14, (x, y) => (y > 24 - 5 * Math.sin(x / 21 + 0.6) - 2 * Math.sin(x / 8) ? '#9ccf8d' : null));
  picture.fill(0, 14, STRIP.width, LAWN - 14, (x, y) => (y > 27 - 3 * Math.sin(x / 15 + 2.4) ? '#7dbb78' : null));
  // A fence, whose boards end in a point.
  for (let left = 2; left < STRIP.width; left += 7) {
    picture.fill(left, 18, 4, LAWN - 18, (x, y) => {
      if (y === 18 && (x === left || x === left + 3)) return null;
      return x === left + 3 ? '#c9b79c' : '#f7efe0';
    });
  }
  picture.fill(0, 21, STRIP.width, 7, (x, y) => ({ 1: '#efe4cf', 2: '#c9b79c' })[y % 5]);
  picture.rect(0, LAWN, STRIP.width, STRIP.height - LAWN, '#6fc15b');
  picture.fill(0, LAWN, STRIP.width, STRIP.height - LAWN, (x, y) => {
    if (y === LAWN) return (x * 7) % 5 < 2 ? null : '#8fd873';
    if ((x * 5 + y * 11) % 23 === 0) return '#93dc78';
    return (x * 3 + y * 7) % 19 === 0 ? '#54a54c' : null;
  });
  for (const [x, y, petals] of [[9, 35, '#ffffff'], [27, 40, '#ffe14d'], [84, 41, '#ff9ec0'], [98, 35, '#ffffff'], [137, 40, '#ffe14d']] as const) {
    picture.dots(petals, [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]);
    picture.dots('#f2932f', [x, y]);
  }
});

const DOG = drawDog();
const BUSH = drawBush();

/** Where the ball is before somebody runs with it. It bounces once. */
function ballAt(since: number) {
  const share = Math.min(1, since / 9);
  if (share < 1) return { x: share * FALLS, y: 20 - Math.sin(share * Math.PI) * 17 + share ** 2 * 15 };
  return { x: FALLS, y: FEET - 3 - [0, 4, 5, 3, 0][Math.min(4, since - 9)] };
}

/** It comes out of its bush and sits. Then, as often as one likes, it runs after the ball, thrown so many pictures ago. */
export function drawGarden(tick: number, since: number | null) {
  const picture = morning();
  const stand = (pose: PixelGrid, left: number) => picture.stamp(pose, Math.round(left), FEET - pose.height + 1);
  const beat = tick % 2;
  const ball = (x: number, y: number) => picture.stamp(BALL, Math.round(x), Math.round(y));
  const home = () => picture.stamp(BUSH, DEN + 3 + (tick < PEEPS && beat ? 1 : 0), FEET - BUSH.height + 2);

  if (since === null || since < 0) {
    if (tick >= DOG_SITS) {
      const isBlinking = [9, 10, 31].includes((tick - DOG_SITS) % 44);
      stand((isBlinking ? DOG.blinking : DOG.sitting)[Math.floor(tick / 2) % 2], PLACE);
    } else if (tick >= PEEPS) stand(DOG.trotting[beat], DEN - (tick - PEEPS) * PACE);
    home();
    return picture;
  }
  if (since < TAKES) {
    const { x, y } = ballAt(since);
    if (since < SEES) stand(DOG.sitting[beat], PLACE);
    else if (since < RUNS) stand(DOG.sitting[beat].mirrored(), PLACE);
    else stand(DOG.trotting[beat].mirrored(), PLACE + ((since - RUNS + 1) / (TAKES - RUNS)) * (FALLS - 22 - PLACE));
    home();
    ball(x, y);
    return picture;
  }
  home();
  if (since < BACK) {
    const left = FALLS - 22 - (since - TAKES) * PACE;
    stand(DOG.trotting[beat], left);
    // Its head goes down one picture out of two.
    ball(left - 2, FEET - 11 + beat);
    return picture;
  }
  stand(DOG.pleased[beat], PLACE);
  ball(PLACE - 4, FEET - 3);
  const age = since - BACK;
  if (age < 12) heart(picture, PLACE + 4 + (Math.floor(age / 3) % 2), 14 - Math.floor(age * 0.8));
  return picture;
}
