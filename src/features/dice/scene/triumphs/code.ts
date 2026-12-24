import { between, envelope } from '../criticalEffect';
import { paintTexture } from '../textures';
import { addShockwave } from './decor';
import { addBurst, paintEmblem } from './props';
import type { Triumph } from './theatre';

/** Signs in one column, each a few squares: no font has them. */
export const SIGNS = 14;
export const COLUMNS = 42;
const FRAMES_A_SECOND = 15;

/** The room of a sign, in dots, and the size of a dot in the picture. */
const CELL = { width: 5, height: 6 };
const DOT = 6;
export const paintColumn = () => paintTexture(CELL.width * DOT, (context, radius) => {
  const top = (-SIGNS * CELL.height * DOT) / 2;
  for (let sign = 0; sign < SIGNS; sign += 1) {
    // White at the bottom, where it falls from, and dimmer and dimmer above.
    const age = (SIGNS - 1 - sign) / SIGNS;
    context.fillStyle = age ? `rgb(${Math.round(40 - age * 30)} 255 ${Math.round(110 - age * 60)} / ${(1 - age) ** 1.3})` : '#eafff0';
    for (let square = 0; square < 20; square += 1) {
      if (Math.random() > 0.46) context.fillRect(-radius + (0.5 + (square % 4)) * DOT, top + (sign * CELL.height + Math.floor(square / 4)) * DOT, DOT - 1, DOT - 1);
    }
  }
}, SIGNS * CELL.height * DOT);

/** The rain almost stops in the air, long enough to walk around the die, then falls again. */
const [SLOWS, GOES_ON] = [1.2, 2];
const warped = (seconds: number) => {
  if (seconds < SLOWS) return seconds;
  return SLOWS + (Math.min(seconds, GOES_ON) - SLOWS) * 0.1 + Math.max(0, seconds - GOES_ON);
};

/** The page shows what it is made of, and somebody has to be followed. */
export const code: Triumph = (theatre) => {
  const maps = [paintColumn(), paintColumn(), paintColumn()];
  maps.forEach((map, kind) => theatre.swarm(COLUMNS / 3, {
    map, additive: true, isWide: true, order: 1 + kind, z: 0.02,
  }, (index) => {
    const rank = index * 3 + kind;
    const [start, speed, size, side] = [between(0, 0.9), between(7, 15), between(0.75, 1.25), between(-0.3, 0.3)];
    return (seconds, { width, height }) => {
      const long = SIGNS * 0.42 * size;
      // Sign after sign, as on an old screen.
      const step = 0.42 * size;
      const distance = Math.floor(((Math.floor(warped(seconds) * FRAMES_A_SECOND) / FRAMES_A_SECOND - start) * speed) / step) * step;
      if (distance < 0) return null;
      const span = height + long * 2;
      return {
        x: ((rank + 0.5 + side) / COLUMNS - 0.5) * width, y: height / 2 + long / 2 - (distance % span), width: 0.35 * size, height: long,
      };
    };
  }, (seconds) => envelope(seconds, [0, 0.15, 2.5, 3.3])));
  addBurst(theatre, 70, {
    colors: [0x1dff62, 0x0c9a35, 0xe6ffec], additive: true, size: [0.08, 0.24], speed: [6, 17], weight: 0, drag: 2.8, spin: 0, order: 5,
  }, 1.9);
  addShockwave(theatre, {
    at: SLOWS, light: '60 255 130', reach: 28, lasts: 0.9,
  });
  // It hops across, and does not look back.
  theatre.swarm(4, {
    map: paintEmblem('code', '#eafff0', 128), colors: [0xffffff, 0x1f8f4a, 0x12602f, 0x0a3a1c], additive: true, isWide: true, order: 6, z: 1.8,
  }, (rank) => (seconds, { width, height }) => {
    // Each picture of it stays a moment behind the one before.
    const age = Math.floor((seconds - rank * 0.07) * FRAMES_A_SECOND) / FRAMES_A_SECOND - 0.5;
    const progress = age / 2.3;
    if (progress < 0 || progress > 1) return null;
    const hop = Math.abs(Math.sin(progress * Math.PI * 6));
    return {
      x: (progress - 0.5) * (width + 3), y: -height * 0.3 + hop * 1.5, turn: -Math.cos(progress * Math.PI * 12) * 0.16, width: 1.7 - rank * 0.1,
    };
  });
};
