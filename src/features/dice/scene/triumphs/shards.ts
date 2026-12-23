import type { Point } from '../ribbons';

/**
 * What is left of a polygon on the side of `own`, halfway to `other`. `lean` moves the border towards the other one,
 * for points that do not lie in the plane of the polygon.
 */
function cut(polygon: readonly Point[], own: Point, other: Point, lean = 0): Point[] {
  const [towardsX, towardsY] = [other[0] - own[0], other[1] - own[1]];
  const beyond = ([x, y]: Point) => (x - (own[0] + other[0]) / 2) * towardsX + (y - (own[1] + other[1]) / 2) * towardsY - lean;
  return polygon.flatMap((from, index) => {
    const to = polygon[(index + 1) % polygon.length];
    const [start, end] = [beyond(from), beyond(to)];
    const share = start / (start - end);
    const crossing: Point[] = (start < 0) === (end < 0) ? [] : [[from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]];
    return start < 0 ? [from, ...crossing] : crossing;
  });
}

/** Breaks a polygon into pieces that fit together, one around each heart. `away` is how far a heart is from its plane. */
export const breakUp = (outline: readonly Point[], hearts: readonly Point[], away: readonly number[] = []): Point[][] => hearts
  .map((own, index) => hearts.reduce((left, other, at) => (at === index ? left : cut(left, own, other, ((away[at] ?? 0) ** 2 - (away[index] ?? 0) ** 2) / 2)), [...outline]))
  .filter(({ length }) => length > 2);

/** The lines along which the pieces touch, the nearest to the middle first, and each from its nearest end. Those of the outline are not cracks. */
export function cracksOf(pieces: readonly Point[][]): Point[][] {
  const cracks = new Map<string, { line: Point[]; away: number; count: number }>();
  pieces.forEach((polygon) => polygon.forEach((from, index) => {
    const to = polygon[(index + 1) % polygon.length];
    const middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    const key = middle.map((value) => value.toFixed(2)).join(' ');
    const line = Math.hypot(...from) < Math.hypot(...to) ? [from, to] : [to, from];
    cracks.set(key, { line, away: Math.hypot(...line[0]), count: (cracks.get(key)?.count ?? 0) + 1 });
  }));
  return [...cracks.values()].filter(({ count }) => count > 1).sort((a, b) => a.away - b.away).map(({ line }) => line);
}
