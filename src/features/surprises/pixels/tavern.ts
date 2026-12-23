import { INK } from '@/features/appearance/pixels/layers';
import { mix, rgb } from '@/features/appearance/pixels/color';
import { drawRows } from '@/features/appearance/pixels/rows';
import { painted, STRIP } from './strip';

const COUNTER = 32;

const MUG = drawRows([
  '..ooooooooo.....',
  '.owwfwwwfwwo....',
  'owwwwwwwwwwwo...',
  'owfwwwwwfwwwoooo',
  '.oawwfawwaaolllo',
  '.oAaaaaaaadollo.',
  '.ollllllllloolo.',
  '.oAaaaaaaadoolo.',
  '.oAaaaaaaadollo.',
  '.ollllllllloooo.',
  '.oAaaaaaaado....',
  '.ooooooooooo....',
], {
  o: INK, w: '#fffaf0', f: '#e6dccb', a: '#c9853f', A: '#eab063', d: '#9a5e30', l: '#8b93a8',
});

const room = painted((picture) => {
  picture.fade(0, COUNTER, ['#2a1a22', '#3f2529', '#5a3430']);
  for (let x = 4; x < STRIP.width; x += 19) picture.rect(x, 0, 1, COUNTER, '#2c1b22');
  // The shelf and its bottles.
  picture.rect(8, 17, 56, 2, '#8a5a3c');
  picture.rect(8, 19, 56, 1, '#4d2f28');
  for (const [x, height, color, light] of [[11, 9, '#3f7a55', '#7cc08a'], [18, 7, '#a33a45', '#e0747a'], [25, 10, '#4a62a8', '#8aa6ea'], [32, 6, '#c9853f', '#f2c277'], [39, 9, '#7a4aa0', '#b78ae0'], [46, 7, '#3f7a55', '#7cc08a'], [54, 10, '#b98a3a', '#f0cf7a']] as const) {
    picture.rect(x - 1, 17 - height, 6, height, INK);
    picture.rect(x, 18 - height, 4, height - 1, color);
    picture.rect(x, 18 - height, 1, height - 1, light);
    picture.rect(x + 1, 14 - height, 2, 4, INK);
    picture.rect(x + 1, 15 - height, 2, 2, '#c9a27a');
  }
  // The window, and the rain that keeps everyone inside.
  picture.rect(103, 4, 26, 20, INK);
  picture.fill(104, 5, 24, 18, (x, y) => (Math.floor(x * 2 + y) % 9 === 0 ? '#7d92c4' : '#26325c'));
  picture.rect(115, 5, 1, 18, INK);
  picture.rect(104, 13, 24, 1, INK);
  picture.rect(0, COUNTER, STRIP.width, 1, '#d99c63');
  picture.rect(0, COUNTER + 1, STRIP.width, STRIP.height - COUNTER, '#94603f');
  picture.rect(0, COUNTER + 5, STRIP.width, 1, '#5f3b2c');
  for (let x = 9; x < STRIP.width; x += 23) picture.rect(x, COUNTER + 2, 12, 1, '#7d4e35');
});

/** A counter, a mug that somebody has just filled, and a candle. */
export function drawTavern(tick: number) {
  const picture = room();
  const warm = rgb('#ffb45a');
  const reach = 40 + [0, 3, 1, 4, 2][tick % 5];
  picture.fill(40, 0, 80, STRIP.height, (x, y) => {
    const below = picture.at(x, y);
    const share = 1 - Math.hypot(x - 84, (y - 22) * 1.3) / reach;
    return below && share > 0 ? mix(below, warm, Math.round(share * 4) * 0.085) : null;
  });
  picture.rect(82, 23, 5, 11, INK);
  picture.rect(83, 24, 3, 9, '#f6ead0');
  picture.rect(79, 33, 11, 2, '#8b93a8');
  const lean = [0, 0, 1, 0, -1][tick % 5];
  picture.rect(83 + (lean > 0 ? 1 : 0), 20, 2, 3, '#ffd45e');
  picture.rect(84 + lean, 18, 1, 2, '#ff9d3c');
  picture.set(84, 21, '#fffbe0');
  picture.stamp(MUG, 62, 24);
  for (const [x, start] of [[66, 0], [70, 8]] as const) {
    const age = (tick + start) % 16;
    const column = x + (Math.floor(age / 4) % 2);
    const below = picture.at(column, 22 - age);
    if (below && age < 13) picture.set(column, 22 - age, mix(below, [255, 255, 255], 0.6 - age * 0.04));
  }
  return picture;
}
