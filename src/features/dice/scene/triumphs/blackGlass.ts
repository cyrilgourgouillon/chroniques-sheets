import {
  BufferGeometry, Color, Float32BufferAttribute, PlaneGeometry, Vector3,
} from 'three';
import { between, TAU } from '../criticalEffect';
import type { Point } from '../ribbons';
import { around } from './theatre';

export const [THICK, BEVEL] = [0.17, 0.055];

/** The edge of the slab, as it comes out of the ground. */
export const createOutline = () => Array.from({ length: 15 }, (_, index): Point => {
  const [angle, reach] = [around(index, 15, 0.7), between(3.9, 5)];
  return [Math.cos(angle) * reach, Math.sin(angle) * reach];
});

/** Volcanic glass is never quite flat: it broke once, long ago, and the waves of those blows are still in it. */
const BLOWS = [{
  x: -6.2, y: 3.4, long: 1.25, deep: 0.17,
}, {
  x: 4.2, y: -6.4, long: 1.7, deep: 0.05,
}];
/** Which way the glass faces, at a place: a little rounded, for the light to glide over it. */
export const facingAt = (x: number, y: number) => {
  const facing = new Vector3(x * 0.07, y * 0.07, 1);
  BLOWS.forEach((blow) => {
    const [awayX, awayY] = [x - blow.x, y - blow.y];
    const away = Math.hypot(awayX, awayY) || 1;
    // Closer and closer together, and fainter and fainter.
    const slope = blow.deep * Math.sin((TAU * away ** 1.12) / blow.long) * Math.exp(-away / 5.5);
    facing.x += (awayX / away) * slope;
    facing.y += (awayY / away) * slope;
  });
  return facing.normalize();
};

/** The top of the slab, from its middle to its edge, in enough points for the waves to be smooth. */
export function layGlass(outline: readonly Point[]) {
  const [perSide, outwards] = [9, 46];
  const top = new PlaneGeometry(1, 1, outline.length * perSide, outwards);
  const [places, facings] = [top.getAttribute('position'), top.getAttribute('normal')];
  for (let point = 0; point < places.count; point += 1) {
    const [course, share] = [(0.5 - places.getX(point)) * outline.length, (places.getY(point) + 0.5) * 0.985];
    const side = Math.min(outline.length - 1, Math.floor(course + 1e-6));
    const [from, to, way] = [outline[side], outline[(side + 1) % outline.length], course - side];
    const [x, y] = [0, 1].map((axis) => (from[axis] + (to[axis] - from[axis]) * way) * share);
    places.setXYZ(point, x, y, THICK);
    facings.setXYZ(point, ...facingAt(x, y).toArray());
  }
  return top;
}

/** Its edge, cut in two: what looks up, and what looks aside. */
export function cutEdge(outline: readonly Point[]) {
  const [bright, dark] = [0xf0e6ff, 0x8a66d8].map((hex) => new Color(hex).toArray());
  const [points, facings, colors]: number[][] = [[], [], []];
  const add = (tone: number[], facing: Vector3, corners: readonly (readonly [number, number, number])[]) => corners.forEach((corner) => {
    points.push(...corner);
    colors.push(...tone);
    facings.push(...facing.toArray());
  });
  outline.forEach((from, index) => {
    const to = outline[(index + 1) % outline.length];
    const [inner, innerTo] = [from, to].map(([x, y]): Point => [x * 0.985, y * 0.985]);
    const outwards = new Vector3(to[1] - from[1], from[0] - to[0], 0).normalize();
    const low = THICK - BEVEL;
    add(bright, outwards.clone().setZ(0.8).normalize(), [[...inner, THICK], [...from, low], [...to, low], [...inner, THICK], [...to, low], [...innerTo, THICK]]);
    add(dark, outwards, [[...from, low], [...from, 0], [...to, 0], [...from, low], [...to, 0], [...to, low]]);
  });
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(points, 3))
    .setAttribute('normal', new Float32BufferAttribute(facings, 3))
    .setAttribute('color', new Float32BufferAttribute(colors, 3));
}

type Corner = readonly [x: number, y: number];
/** A corner of a slab cut into smaller ones, for its waves to show: how each of them faces comes from where it lies. */
export function finely([a, b, c]: readonly [Corner, Corner, Corner], add: (corners: [Corner, Corner, Corner]) => void) {
  const longest = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(c[0] - a[0], c[1] - a[1]));
  const cuts = Math.min(7, Math.max(2, Math.ceil(longest / 0.26)));
  const at = (first: number, second: number): Corner => {
    const [one, two] = [first / cuts, second / cuts];
    return [a[0] + (b[0] - a[0]) * one + (c[0] - a[0]) * two, a[1] + (b[1] - a[1]) * one + (c[1] - a[1]) * two];
  };
  for (let first = 0; first < cuts; first += 1) {
    for (let second = 0; second < cuts - first; second += 1) {
      add([at(first, second), at(first + 1, second), at(first, second + 1)]);
      if (first + second < cuts - 1) add([at(first + 1, second), at(first + 1, second + 1), at(first, second + 1)]);
    }
  }
}
