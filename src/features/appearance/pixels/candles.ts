import { mix, rgb } from './color';
import { INK } from './layers';
import type { PixelGrid } from './PixelGrid';

export interface DeathSaves {
  successes: number;
  failures: number;
}

/** From left to right, at the feet of the character. The one in the middle stays clear of the gem of the frame. */
const CANDLES = [{ x: 8, height: 8 }, { x: 24, height: 5 }, { x: 40, height: 7 }] as const;
const FOOT = 52;
/** How far each flame leans, picture after picture. Each candle starts elsewhere. */
const SWAY = [0, 0, 1, 0, -1, 0, 0, -1, 0, 1];

/**
 * Three candles watch over a character at 0 hit points. Each failure blows one out, from the right.
 * Each success makes the others burn higher. After a fall, they are lit one by one.
 */
export function drawCandles(picture: PixelGrid, { successes, failures }: DeathSaves, { tick = 0, lit = CANDLES.length }: { tick?: number; lit?: number } = {}) {
  const burning = Math.min(lit, CANDLES.length - failures);
  CANDLES.forEach(({ x, height }, index) => {
    if (index < burning) picture.glow(x, FOOT - height - 3, 9 + successes * 2, '#ffb14e', 0.75 + successes * 0.12);
  });
  CANDLES.forEach(({ x, height }, index) => {
    const top = FOOT - height;
    picture.rect(x - 2, top, 5, height, INK);
    picture.rect(x - 1, top, 3, height - 1, '#f4e8cc');
    picture.rect(x + 1, top + 1, 1, height - 2, '#c7ae86');
    picture.set(x - 1, top + 2, '#ffffff');
    picture.set(x, top - 1, INK);
    const moment = tick + index * 3;
    if (index < burning) {
      const rise = 3 + successes;
      const lean = SWAY[moment % SWAY.length];
      const isShort = moment % 4 === 3 ? 1 : 0;
      for (let step = 0; step < rise - isShort; step += 1) {
        const y = top - 2 - step;
        const center = x + (step > 1 ? lean : 0);
        picture.set(center, y, step < rise - 2 ? '#fff3b8' : '#ffb83d');
        if (step > 0 && step < rise - 1) picture.dots('#ff9a2e', [center - 1, y], [center + 1, y]);
      }
      return;
    }
    // A thread of smoke, once a candle has burned.
    for (let step = 0; step < 6; step += 1) {
      const [column, row] = [x + SWAY[(moment + step) % SWAY.length], top - 2 - step];
      const below = picture.at(column, row);
      if (below && (step + moment) % 3) picture.set(column, row, mix(below, rgb('#c9cede'), 0.5 - step * 0.06));
    }
  });
}
