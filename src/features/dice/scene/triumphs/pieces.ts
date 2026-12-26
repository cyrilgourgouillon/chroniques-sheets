import {
  BufferGeometry, Float32BufferAttribute, Mesh, Quaternion, Vector3, type BufferAttribute, type Material, type Object3D,
} from 'three';
import type { Point } from '../ribbons';
import { breakUp } from './shards';

/** One piece of something broken, and where its middle was. */
export interface Fragment {
  /** First and last point of the geometry. */
  from: number;
  to: number;
  middle: Vector3;
}

/** Something in pieces, all in one geometry, and what it was like when it was whole. */
export interface Broken {
  geometry: BufferGeometry;
  places: readonly number[];
  normals: readonly number[];
  pieces: readonly Fragment[];
}

/** How far a piece is from its place, and how it is turned on itself. */
export interface Placement {
  aside: Vector3;
  turned: Quaternion;
}

const [corner, placement] = [new Vector3(), { aside: new Vector3(), turned: new Quaternion() }];

/** Moves each piece away from its place. `place` fills in the given placement, and may give back another size than its own. */
export function arrange({
  geometry, places, normals, pieces,
}: Broken, place: (placement: Placement, index: number) => number | void) {
  const [placed, faced] = ['position', 'normal'].map((name) => geometry.getAttribute(name) as BufferAttribute);
  const { aside, turned } = placement;
  pieces.forEach(({ from, to, middle }, piece) => {
    aside.set(0, 0, 0);
    turned.identity();
    const size = place(placement, piece) ?? 1;
    for (let index = from; index < to; index += 1) {
      corner.fromArray(places, index * 3).sub(middle).multiplyScalar(size).applyQuaternion(turned)
        .add(middle)
        .add(aside);
      placed.setXYZ(index, corner.x, corner.y, corner.z);
      corner.fromArray(normals, index * 3).applyQuaternion(turned);
      faced.setXYZ(index, corner.x, corner.y, corner.z);
    }
  });
  placed.needsUpdate = true;
  faced.needsUpdate = true;
}

const geometryOf = (places: readonly number[], normals: readonly number[], uvs: readonly number[]) => new BufferGeometry()
  .setAttribute('position', new Float32BufferAttribute(places, 3))
  .setAttribute('normal', new Float32BufferAttribute(normals, 3))
  .setAttribute('uv', new Float32BufferAttribute(uvs, 2));

/** The skin of a die and its edges, as they are drawn. */
export const skinOf = (body: Object3D) => body.children.find((child): child is Mesh<BufferGeometry, Material[]> => child instanceof Mesh);

/**
 * The die comes apart: each of its faces leaves with what was under it, and with its number. The faces are the first
 * material, and the break the second one. `cuts` says in how many pieces a face goes, one or three.
 */
export function breakDie(body: Object3D, cuts: (middle: Vector3) => 1 | 3 = () => 1): Broken | null {
  const die = skinOf(body);
  if (!die) return null;
  const [{ count: length }] = die.geometry.groups;
  const [skin, uv] = [die.geometry.getAttribute('position'), die.geometry.getAttribute('uv')];
  const places: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const pieces: Fragment[] = [];
  const pose = body.quaternion.clone().multiply(die.quaternion);
  const [along, across] = [new Vector3(), new Vector3()];
  interface Corner { place: Vector3; uv: readonly [number, number] }
  const add = (corners: readonly Corner[]) => {
    const [first, second, third] = corners;
    const facing = along.subVectors(second.place, first.place).cross(across.subVectors(third.place, first.place)).normalize().toArray();
    corners.forEach((own) => {
      places.push(...own.place.toArray());
      normals.push(...facing);
      uvs.push(...own.uv);
    });
  };
  const middleOf = (corners: readonly Corner[]) => corners.reduce((sum, { place }) => sum.add(place), new Vector3()).divideScalar(corners.length);
  for (let start = 0; start < length; start += 3) {
    const face = [0, 1, 2].map((point): Corner => ({
      place: new Vector3().fromBufferAttribute(skin, start + point).applyQuaternion(pose), uv: [uv.getX(start + point), uv.getY(start + point)],
    }));
    const shares = [0, 1, 2].map(() => 1 + Math.random());
    const whole = shares.reduce((sum, share) => sum + share, 0);
    // Where a face gives way: never quite in its middle.
    const gives: Corner = {
      place: face.reduce((sum, { place }, index) => sum.addScaledVector(place, shares[index] / whole), new Vector3()),
      uv: [0, 1].map((axis) => face.reduce((sum, own, index) => sum + own.uv[axis] * (shares[index] / whole), 0)) as [number, number],
    };
    const parts = cuts(middleOf(face)) === 1 ? [face] : face.map((from, side) => [from, face[(side + 1) % 3], gives]);
    parts.forEach((part) => {
      const middle = middleOf(part);
      const heart: Corner = { place: middle.clone().multiplyScalar(0.42), uv: [0, 0] };
      const from = places.length / 3;
      add(part);
      part.forEach(({ place }, side) => add([{ place, uv: [0, 0] }, heart, { place: part[(side + 1) % 3].place, uv: [0, 0] }]));
      pieces.push({ from, to: places.length / 3, middle });
    });
  }
  const geometry = geometryOf(places, normals, uvs);
  // Twelve points to a piece: its face, then the break.
  pieces.forEach(({ from }) => {
    geometry.addGroup(from, 3, 0);
    geometry.addGroup(from + 3, 9, 1);
  });
  return {
    geometry, places, normals, pieces,
  };
}

/** A crack wanders, and both of its sides wander with it: where a point goes only depends on where it was. The rim stays as it is. */
export const CRACK_STEPS = 6;
export const wanders = (line: readonly Point[], radius: number, strength = 0.17): Point[] => line.slice(1).flatMap(([toX, toY], index) => {
  const [fromX, fromY] = line[index];
  return Array.from({ length: CRACK_STEPS }, (_, step): Point => {
    const share = step / CRACK_STEPS;
    const [x, y] = [fromX + (toX - fromX) * share, fromY + (toY - fromY) * share];
    const aside = Math.sin(share * Math.PI) * strength * Math.min(1, Math.max(0, (radius - Math.hypot(x, y)) * 4));
    return [x + Math.sin(y * 3.7 + x * 1.9) * aside, y + Math.sin(x * 4.3 - y * 2.3) * aside];
  });
});

/** Something flat and round, painted once, in pieces that fit together. `hollow` is how much its sides are raised. */
export function breakPlate(radius: number, outline: readonly Point[], hearts: readonly Point[], { hollow = 0, wander = 0.17 } = {}) {
  const polygons = breakUp(outline, hearts);
  const places: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const pieces = polygons.map((polygon): Fragment => {
    const from = places.length / 3;
    const [middleX, middleY] = [0, 1].map((axis) => polygon.reduce((sum, point) => sum + point[axis], 0) / polygon.length);
    const add = (x: number, y: number) => {
      places.push(x, y, 0);
      normals.push(...corner.set(-x * hollow, -y * hollow, 1).normalize().toArray());
      uvs.push(x / radius / 2 + 0.5, y / radius / 2 + 0.5);
    };
    const edge = wanders([...polygon, polygon[0]], radius, wander);
    edge.forEach((point, index) => {
      add(middleX, middleY);
      add(...point);
      add(...edge[(index + 1) % edge.length]);
    });
    return { from, to: places.length / 3, middle: new Vector3(middleX, middleY, 0) };
  });
  return {
    geometry: geometryOf(places, normals, uvs), places, normals, pieces, polygons,
  };
}

/** A circle, as a polygon. */
export const circle = (radius: number, corners = 64): Point[] => Array.from({ length: corners }, (_, index) => [Math.cos((index / corners) * Math.PI * 2) * radius, Math.sin((index / corners) * Math.PI * 2) * radius]);

/** Where the pieces of a plate have their heart: as the seeds of a sunflower, tighter towards the blow. */
export const seeds = (count: number, radius: number, { tight = 0.66, first = [0.2, 0.1] as Point } = {}) => Array.from({ length: count }, (_, index): Point => {
  const [angle, away] = [index * 2.39996 + (Math.random() - 0.5) * 0.8, 0.5 + radius * 0.92 * ((index + Math.random() * 0.8) / count) ** tight];
  return index ? [first[0] + Math.cos(angle) * away, first[1] + Math.sin(angle) * away] : first;
});
