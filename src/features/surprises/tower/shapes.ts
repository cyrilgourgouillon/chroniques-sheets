import {
  cross, dot, getDieMesh, scale, unit, type Vector,
} from '@/features/dice/model/dieMesh';
import type { Point } from './physics';

/** All but the d4: it leaves nothing to stand on, and the tower would be lost as soon as it came. Every other die has a side across from each of its sides. */
export const SIDES = [6, 8, 10, 12, 20] as const;
export type Sides = (typeof SIDES)[number];

/** The radius of a die here. The physics counts in it. */
export const RADIUS = 14;

/** From where each die is looked at: some of its faces are seen edge-on, and those are what it lies on. */
const SEEN_FROM: Readonly<Record<Sides, Vector>> = {
  6: [1, 0, 0],
  8: [1, 1, 0],
  10: [Math.cos(Math.PI / 10), Math.sin(Math.PI / 10), 0],
  12: [0, 0, 1],
  20: [0, 0, 1],
};

export interface DieShape {
  /** What it looks like from the front, turning the way that a clock does. Down is positive. */
  outline: readonly Point[];
  /** What becomes the right of the screen, its top, and the way to who looks at it. */
  view: { right: Vector; up: Vector; toward: Vector };
  /** How far it has to be turned to lie on each of its sides, from 0 to a whole turn. */
  flats: readonly number[];
}

/** The outline of a few points, without those in the middle of a side. */
function outlineOf(points: readonly Point[]) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const isStraight = (from: Point, middle: Point, to: Point) => (middle.x - from.x) * (to.y - from.y) - (middle.y - from.y) * (to.x - from.x) <= 1e-6;
  const half = (row: readonly Point[]) => {
    const kept: Point[] = [];
    row.forEach((point) => {
      while (kept.length > 1 && isStraight(kept[kept.length - 2], kept[kept.length - 1], point)) kept.pop();
      kept.push(point);
    });
    return kept.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

function shapeOf(sides: Sides): DieShape {
  const toward = unit(SEEN_FROM[sides]);
  const right = unit(cross(Math.abs(toward[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1], toward));
  const up = cross(toward, right);
  const corners = getDieMesh(sides, 1).faces.flatMap(({ vertices }) => vertices).map((vertex) => scale(vertex, RADIUS));
  const outline = outlineOf(corners.map((corner) => ({ x: dot(corner, right), y: -dot(corner, up) })));
  const flats = outline.map((from, index) => {
    const to = outline[(index + 1) % outline.length];
    const outward = Math.atan2(from.x - to.x, to.y - from.y);
    return (Math.PI / 2 - outward + 4 * Math.PI) % (2 * Math.PI);
  }).sort((a, b) => a - b);
  return { outline, view: { right, up, toward }, flats };
}

export const SHAPES = Object.fromEntries(SIDES.map((sides) => [sides, shapeOf(sides)])) as unknown as Readonly<Record<Sides, DieShape>>;
