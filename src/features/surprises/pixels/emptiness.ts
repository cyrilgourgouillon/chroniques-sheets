import { mix, rgb } from '@/features/appearance/pixels/color';
import { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { isWoven } from '@/shared/utils/weave';

export const EMPTINESS = { width: 150, height: 74 };
const [MIDDLE, TABLE] = [75, 55];
/** The colour of the page once there is nothing left to light. */
const DARK = '#06070d';
/** When the tumbleweed comes in, and how long it takes to cross. */
const [ENTERS, CROSSES] = [16, 40];
export const EMPTINESS_ENDS = 74;

let table: PixelGrid | undefined;

/** A lamp, its light, and the table under it. */
function setTable() {
  const picture = new PixelGrid(EMPTINESS.width, EMPTINESS.height);
  picture.rect(0, 0, picture.width, picture.height, DARK);
  picture.fill(0, TABLE - 11, picture.width, 27, (x, y) => {
    const away = Math.hypot((x - MIDDLE) / 62, (y - TABLE) / 11);
    if (away > 1) {
      // The thickness of its edge.
      return y > TABLE && Math.hypot((x - MIDDLE) / 62, (y - TABLE - 4) / 11) < 1 ? '#2a1712' : null;
    }
    if (away > 0.96) return '#8a5a3a';
    return (Math.floor(y * 1.7 + Math.sin(x * 0.12) * 2) % 5 === 0) ? '#5a3826' : '#6d4630';
  });
  picture.rect(MIDDLE, 0, 1, 5, '#4a4f63');
  picture.fill(MIDDLE - 9, 5, 19, 6, (x, y) => (Math.abs(x - MIDDLE) <= 3 + (y - 5) * 1.2 ? ['#4f7a5c', '#3f6a4e', '#2f5540'][Math.floor((y - 5) / 2)] : null));
  picture.rect(MIDDLE - 3, 11, 7, 1, '#fff6c8');
  return picture;
}

/** Whoever forgets the die still gets the light. */
const lit = (picture: PixelGrid, strength: number) => picture.fill(0, 11, picture.width, picture.height - 11, (x, y) => {
  const below = picture.at(x, y);
  const share = (1 - Math.abs(x - MIDDLE) / (6 + (y - 11) * 0.98)) * strength;
  const isTable = y > TABLE - 11;
  // Under the table, it is still night.
  if (!below || share <= 0 || (isTable && below[0] < 60)) return null;
  return isWoven(x, y, Math.min(1, share * 1.9)) ? mix(below, rgb('#ffe6a0'), isTable ? 0.34 : 0.13) : null;
});

/** Where the die would be, drawn in the dust. */
const HEXAGON = [[0, -7], [3, -6], [6, -4], [7, -1], [7, 2], [6, 5], [3, 6], [0, 7], [-3, 6], [-6, 5], [-7, 2], [-7, -1], [-6, -4], [-3, -6]] as const;

/** Twigs in a ball. The wind does the rest. */
function drawTumbleweed(picture: PixelGrid, x: number, y: number, turn: number) {
  picture.fill(x - 8, TABLE + 5, 17, 2, (column, row) => {
    const below = picture.at(column, row);
    return below && mix(below, rgb('#1a0f0c'), 0.42);
  });
  picture.fill(x - 8, y - 8, 17, 17, (column, row) => {
    const [across, down] = [column - x, row - y];
    const away = Math.hypot(across, down);
    if (away > 7.6) return null;
    const angle = Math.atan2(down, across) + turn;
    const twig = Math.sin(angle * 5 + away * 1.15) + Math.sin(angle * 3 - away * 1.7 + 1);
    if (twig > 0.62) return across + down < -2 ? '#e8c37a' : '#c0904a';
    if (twig > 0.1 || away > 6.7) return '#8a6230';
    return twig > -0.9 ? '#4f3719' : null;
  });
}

/** Nothing falls. Then something goes by, which is not a die. */
export function drawEmptiness(tick: number) {
  table ??= setTable();
  const picture = table.map((pixel) => pixel);
  // The lamp hesitates before it stays on.
  const flickers = [0, 0, 0.9, 0.2, 0, 1, 0.5, 1];
  lit(picture, flickers[tick] ?? 1);
  if (tick > 10) {
    HEXAGON.forEach(([x, y], index) => {
      if ((index + Math.floor(tick / 6)) % 3) picture.set(MIDDLE + x, TABLE + Math.round(y * 0.62), '#d8b98a');
    });
  }
  const way = (tick - ENTERS) / CROSSES;
  if (way > 0 && way < 1) {
    const hop = Math.abs(Math.sin(way * Math.PI * 4)) * (9 - way * 3);
    drawTumbleweed(picture, Math.round(-10 + way * (EMPTINESS.width + 20)), Math.round(TABLE - 1 - hop), -way * 22);
  }
  // The wind leaves a little dust behind.
  for (const [start, high] of [[ENTERS + 6, 3], [ENTERS + 15, 1], [ENTERS + 24, 4]]) {
    const age = tick - start;
    if (age > 0 && age < 14) picture.dots('#a8835a', [Math.round((start - ENTERS) * 4.1 + age * 1.3), TABLE + high], [Math.round((start - ENTERS) * 4.1 + age * 2 - 5), TABLE + high - 2]);
  }
  return picture;
}
