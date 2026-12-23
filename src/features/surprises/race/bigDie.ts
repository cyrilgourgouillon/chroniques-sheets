import { mix, rgb } from '@/features/appearance/pixels/color';
import { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { drawRows } from '@/features/appearance/pixels/rows';
import { INK } from './pictures';

/** Picked up on the way. Three of them, and a bad roll may be thrown again. */
export const LUCKY_DIE = drawRows(['..ooooo..', '.olrrrdo.', 'olrrrrrdo', 'olrwwwrdo', 'olrrwrrdo', 'olrrrrrdo', 'odrrrrddo', '.oddrddo.', '..ooooo..'], {
  o: INK, r: '#e8a93a', l: '#ffe795', d: '#b06f1c', w: '#fffbe6',
});

/** The three points of the inner face, and the six of the outline, for a die that has turned by this angle. */
const pointsOf = (radius: number, turn: number) => Array.from({ length: 6 }, (_, index) => [Math.cos(turn + (index * Math.PI) / 3) * radius, Math.sin(turn + (index * Math.PI) / 3) * radius] as const);

const isInside = (points: readonly (readonly [number, number])[], x: number, y: number) => points.every(([fromX, fromY], index) => {
  const [toX, toY] = points[(index + 1) % points.length];
  return (toX - fromX) * (y - fromY) - (toY - fromY) * (x - fromX) >= 0;
});

/** How far its lowest corner is under its middle: a die does not roll as a ball does. */
export const depthOf = (radius: number, turn: number) => Math.max(...pointsOf(radius, turn).map(([, y]) => y));

/** A d20 seen from the front, in the colours of the set of the character. `mark` tells which squares of its face are engraved. */
export function drawBigDie(radius: number, turn: number, ramp: readonly string[], ink: string, mark?: (x: number, y: number) => boolean) {
  const size = radius * 2 + 3;
  const middle = radius + 1;
  const picture = new PixelGrid(size, size);
  const outline = pointsOf(radius, turn);
  const face = [0, 2, 4].map((index) => [outline[index][0] * 0.6, outline[index][1] * 0.6] as const);
  const shade = (share: number) => rgb(ramp[Math.min(ramp.length - 1, Math.max(0, Math.round(share * (ramp.length - 1))))]);
  picture.fill(0, 0, size, size, (column, row) => {
    const [x, y] = [column - middle, row - middle];
    if (!isInside(outline, x, y)) return null;
    if (isInside(face, x, y)) return mark?.(x, y) ? ink : shade(0.62);
    // Each side takes the light by the way it is turned: from above, and from ahead.
    const side = Math.floor(((((Math.atan2(y, x) - turn) / (Math.PI / 3)) % 6) + 6) % 6);
    const facing = turn + (side + 0.5) * (Math.PI / 3);
    return shade(0.42 - Math.sin(facing) * 0.26 + Math.cos(facing) * 0.12);
  });
  const line = (from: readonly [number, number], to: readonly [number, number], paint: ReturnType<typeof rgb>) => {
    const steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]));
    for (let step = 0; step <= steps; step += 1) picture.set(Math.round(middle + from[0] + ((to[0] - from[0]) * step) / steps), Math.round(middle + from[1] + ((to[1] - from[1]) * step) / steps), paint);
  };
  const [edge, seam] = [rgb(INK), mix(shade(0), rgb(INK), 0.35)];
  face.forEach((point, index) => {
    line(point, face[(index + 1) % 3], seam);
    [0, 1, 5].forEach((next) => line(point, outline[(index * 2 + next) % 6], seam));
  });
  outline.forEach((point, index) => line(point, outline[(index + 1) % 6], edge));
  return picture;
}
