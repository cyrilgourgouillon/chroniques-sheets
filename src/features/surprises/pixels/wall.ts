import {
  catWalking, curledCat, purringCat, satCat, type CatLook,
} from '@/features/appearance/pixels/cat';
import { rgb } from '@/features/appearance/pixels/color';
import type { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { heart } from '@/features/appearance/pixels/portrait';
import { painted, STRIP } from './strip';

const TOP = 34;
const PLACE = 62;
const PACE = 2.6;
const ARRIVED = Math.ceil((STRIP.width - PLACE) / PACE);
const PURRS_AT = ARRIVED + 12;
const PURRS_UNTIL = PURRS_AT + 26;
/** From here on, it only breathes. */
export const CURLED_UP = PURRS_UNTIL + 14;

/** The top of an old wall, in the evening. */
const evening = painted((picture) => {
  picture.fade(0, TOP, ['#1c2150', '#33306b', '#5d4380', '#96587f', '#cf7f6d']);
  picture.dots('#dfe4ff', [12, 6], [30, 3], [47, 10], [58, 4], [78, 7], [104, 3], [118, 12], [131, 6], [90, 13], [22, 14]);
  picture.fill(112, 4, 15, 15, (x, y) => (Math.hypot(x - 119, y - 11) < 6.2 && Math.hypot(x - 116, y - 9.5) > 5.2 ? '#ffeec2' : null));
  // Roofs, far behind.
  for (const [left, width, height] of [[-4, 24, 11], [18, 16, 15], [40, 26, 9], [88, 20, 13], [110, 34, 9]] as const) {
    picture.fill(left, TOP - height, width, height, (x, y) => (Math.abs(x - left - width / 2) < (y - TOP + height + 1) * 1.7 || y > TOP - height + 6 ? '#3a2b57' : null));
    picture.rect(left + Math.floor(width / 2) + 2, TOP - 4, 2, 2, '#ffcf6b');
  }
  picture.rect(0, TOP, STRIP.width, 1, '#b99aa6');
  picture.rect(0, TOP + 1, STRIP.width, STRIP.height - TOP - 1, '#7a6079');
  picture.fill(0, TOP + 1, STRIP.width, STRIP.height - TOP - 1, (x, y) => {
    const row = Math.floor((y - TOP - 1) / 4);
    return (y - TOP - 1) % 4 === 3 || (x + row * 6) % 13 === 0 ? '#58435f' : null;
  });
});

function drawHearts(picture: PixelGrid, since: number) {
  for (const [x, start] of [[-5, 0], [12, 4], [4, 9], [-3, 14]]) {
    const age = since - start;
    if (age >= 0 && age < 12) heart(picture, PLACE + x + (Math.floor(age / 3) % 2), 16 - age);
  }
}

/** Called, it comes along the wall, purrs, and settles for good. Not tamed yet, it only opens an eye. Then the other. */
export function drawWall(cat: CatLook | null, tick: number) {
  const picture = evening();
  if (!cat) {
    const isShut = tick < 12 || [40, 41, 66, 67, 70].includes(tick % 90);
    if (!isShut) {
      picture.dots('#ffe98a', [68, 27], [68, 28]);
      if (tick > 18) picture.dots('#ffe98a', [73, 27], [73, 28]);
    }
    // Ivy, thick enough to hide in.
    picture.fill(52, 18, 38, TOP - 18, (x, y) => {
      if (picture.at(x, y)?.join() === rgb('#ffe98a').join()) return null;
      const depth = 1 - Math.hypot((x - 70.5) / 19, (y - TOP) / 15);
      if (depth <= 0) return null;
      return (x * 5 + y * 3) % 7 < 2 ? '#274a47' : '#17302f';
    });
    return picture;
  }
  const stand = (pose: PixelGrid, left: number) => picture.stamp(pose, Math.round(left), TOP - pose.height + 1);
  if (tick < ARRIVED) stand(catWalking(cat, tick), STRIP.width - tick * PACE);
  else if (tick >= CURLED_UP) stand(curledCat(cat, tick), PLACE - 3);
  else if (tick >= PURRS_AT && tick < PURRS_UNTIL) {
    stand(purringCat(cat, tick), PLACE);
    drawHearts(picture, tick - PURRS_AT);
  } else stand(satCat(cat, tick), PLACE);
  return picture;
}

/** The die is on the table. The cat was only passing by. */
const DIE_ROWS = [
  '...ooo...',
  '.oorrroo.',
  'orlrrrrdo',
  'orllrrddo',
  'orlwwwrdo',
  'orrlwrddo',
  'orrrrrddo',
  '.oorrdoo.',
  '...ooo...',
];
const DIE_COLORS: Record<string, string> = {
  o: '#3a0c1e', r: '#d8354a', l: '#ff8a7a', d: '#97203c', w: '#ffe9c4',
};
export const THEFT = { width: 120, height: 20 };
const TABLE = 52;
const REACHED = 26;
const STARES_UNTIL = 40;
export const THEFT_ENDS = 86;

/** Without a cat, the die leaves on its own: it has had enough. */
export function drawTheft(picture: PixelGrid, cat: CatLook | null, tick: number) {
  const floor = THEFT.height - 1;
  const die = (left: number, top: number) => DIE_ROWS.forEach((row, y) => [...row].forEach((mark, x) => {
    if (DIE_COLORS[mark]) picture.set(left + x, top + y, DIE_COLORS[mark]);
  }));
  if (!cat) {
    const hop = Math.max(0, tick - STARES_UNTIL);
    die(TABLE - Math.floor(hop * 1.6), floor - 8 - (hop ? [0, 2, 3, 2][tick % 4] : 0));
    return picture;
  }
  const goes = Math.max(0, tick - STARES_UNTIL);
  const left = tick < REACHED ? THEFT.width - ((THEFT.width - TABLE - 10) / REACHED) * tick : TABLE + 10 - goes * 2.2;
  const isStaring = tick >= REACHED && tick < STARES_UNTIL;
  const pose = isStaring ? satCat(cat, tick) : catWalking(cat, tick);
  picture.stamp(pose, Math.round(left), floor - pose.height + 1);
  die(goes ? Math.round(left) - 7 : TABLE, goes ? floor - 11 : floor - 8);
  return picture;
}
