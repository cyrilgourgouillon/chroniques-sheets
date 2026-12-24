import { INK } from '@/features/appearance/pixels/layers';
import { mix, rgb } from '@/features/appearance/pixels/color';
import { drawRows } from '@/features/appearance/pixels/rows';
import { painted, STRIP } from './strip';

const COLORS = {
  o: INK, b: '#a5663c', B: '#c98a55', d: '#7a4730', g: '#d9a441', G: '#ffe08a', k: '#241a1e', y: '#ffe08a', w: '#fffaf0', r: '#5a1226', t: '#e8607a', T: '#ff9aa8', e: '#ffd23f',
};
export const CHEST = drawRows([
  '...oooooooooooooooooooo...',
  '..oBBBBBBBBBBBBBBBBBBBBo..',
  '.ogBbbbbbbbbbbbbbbbbbbbgo.',
  '.ogbbbbbbbbbbbbbbbbbbbbgo.',
  '.ogddddddddddddddddddddgo.',
  'oGggggggggggggggggggggggGo',
  'oooooooooooookkoooooooooo.',
  'oGgggggggggggykkyggggggggo',
  '.ogBbbbbbbbbykkybbbbbbbgo.',
  '.ogbbbbbbbbbyyyybbbbbbbgo.',
  '.ogbbbbbbbbbbbbbbbbbbbbgo.',
  '.ogbbbbbbbbbbbbbbbbbbbbgo.',
  '.ogddddddddddddddddddddgo.',
  '.oggggggggggggggggggggggo.',
  '.oooooooooooooooooooooooo.',
], COLORS);
/** One eye opens in the lock, when nobody looks. */
export const PEEKING = drawRows(['yeky', 'yeey'], COLORS);
const LID = drawRows([
  '..oooooooooooooooooooooo..',
  '.ogBBBBBBBBBBBBBBBBBBBBgo.',
  '.ogbbbwwkbbbbbbbbwwkbbbgo.',
  '.ogbbbwkkbbbbbbbbwkkbbbgo.',
  '.ogddddddddddddddddddddgo.',
  'oGggggggggggggggggggggggGo',
  '.owwwowwwowwwowwwowwwowwo.',
  '..owo.owo.owo.owo.owo.oo..',
], COLORS);
const JAW = drawRows([
  '..o...o...o...o...o...o...',
  '.owo.owo.owo.owo.owo.owoo.',
  'owwwowwwowwwowwwowwwowwwwo',
  'oGgggggggttttttggggggggggo',
  '.ogBbbbbbtTttttbbbbbbbbgo.',
  '.ogbbbbbbtTttttbbbbbbbbgo.',
  '.ogbbbbbbbttttbbbbbbbbbgo.',
  '.ogddddddddddddddddddddgo.',
  '.oggggggggggggggggggggggo.',
  '.oooooooooooooooooooooooo.',
], COLORS);

const FLOOR = 34;
const LEFT = 57;

const cellar = painted((picture) => {
  picture.rect(0, 0, STRIP.width, FLOOR, '#2b2a3c');
  picture.fill(0, 0, STRIP.width, FLOOR, (x, y) => {
    const row = Math.floor(y / 7);
    if (y % 7 === 6 || (x + row * 9) % 18 === 0) return '#1c1b2b';
    return y % 7 === 0 ? '#3a394f' : null;
  });
  picture.fade(FLOOR, STRIP.height, ['#4a4760', '#38364c']);
  picture.rect(0, FLOOR, STRIP.width, 1, '#5f5c78');
  for (const x of [22, 118]) {
    picture.rect(x - 1, 15, 4, 9, INK);
    picture.rect(x, 16, 2, 8, '#8a5a3c');
  }
});

/** `openedFor` counts the pictures since somebody trusted it. */
export function drawMimic(tick: number, openedFor: number | null) {
  const picture = cellar();
  const warm = rgb('#ff9d4a');
  for (const x of [22, 118]) {
    const beat = (tick + x) % 4;
    picture.fill(x - 24, 0, 50, STRIP.height, (column, y) => {
      const below = picture.at(column, y);
      const share = 1 - Math.hypot(column - x - 0.5, y - 12) / (21 + beat);
      return below && share > 0 ? mix(below, warm, Math.round(share * 4) * 0.09) : null;
    });
    picture.rect(x - 1, 11, 4, 4, '#f9902e');
    picture.rect(x, 9 - (beat % 2), 2, 5, '#ffd45e');
  }
  if (openedFor === null) {
    picture.stamp(CHEST, LEFT, FLOOR + 6 - CHEST.height);
    if (tick % 44 > 36 && tick % 44 < 41) picture.stamp(PEEKING, LEFT + 12, FLOOR + 6 - 7);
    return picture;
  }
  // It leaps, then chews.
  const gape = openedFor < 9 ? [6, 9, 10, 10, 9, 4, 1, 1, 6][openedFor] : [5, 6, 3, 1, 1, 3][Math.floor(openedFor / 2) % 6];
  const leap = openedFor < 5 ? [2, 5, 6, 4, 1][openedFor] : 0;
  const jawTop = FLOOR + 6 - JAW.height - leap;
  const lidTop = jawTop - LID.height + 3 - gape;
  picture.rect(LEFT + 2, lidTop + 5, 22, jawTop - lidTop + 2, INK);
  picture.rect(LEFT + 3, lidTop + 5, 20, jawTop - lidTop + 2, COLORS.r);
  picture.rect(LEFT + 9, jawTop - Math.floor(gape / 2), 6, Math.floor(gape / 2) + 4, COLORS.t);
  picture.rect(LEFT + 10, jawTop - Math.floor(gape / 2), 1, Math.floor(gape / 2) + 4, COLORS.T);
  picture.stamp(LID, LEFT, lidTop);
  picture.stamp(JAW, LEFT, jawTop);
  return picture;
}
