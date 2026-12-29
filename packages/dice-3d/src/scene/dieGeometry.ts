import {
  BufferGeometry, Color, Float32BufferAttribute, SRGBColorSpace,
} from 'three';
import {
  add, cross, dot, scale, subtract, unit, type DieFace, type Vector,
} from '../model/dieMesh';
import { faceAtlas } from './faceAtlas';
import type { Gem, Matter } from '../model/gems';
import { createGemShader } from './gems';

/** Width of the polished edges, in die radii. */
const BEVEL = 0.045;

interface Corner {
  position: Vector;
  normal: Vector;
}

interface Buffers {
  positions: number[];
  normals: number[];
  uvs: number[];
}

function addTriangle({ positions, normals, uvs }: Buffers, corners: Corner[], outward: Vector, uv?: (point: Vector) => [number, number]) {
  const [a, b, c] = corners.map(({ position }) => position);
  const facesOut = dot(cross(subtract(b, a), subtract(c, a)), outward) > 0;
  (facesOut ? corners : [...corners].reverse()).forEach(({ position, normal }) => {
    positions.push(...position);
    normals.push(...normal);
    uvs.push(...(uv?.(position) ?? [0, 0]));
  });
}

const middle = (points: Vector[]) => scale(points.reduce(add), 1 / points.length);

/** Tints the edges with the resin around them, a little brighter since they catch the light. */
function tintEdges(positions: number[], {
  ramp, edge = ramp, stain, phase, dye,
}: Gem, matter: Matter) {
  const shade = createGemShader({
    ramp: edge, stain, phase, dye,
  }, matter);
  const tint = new Color();
  return positions.flatMap((_, index) => {
    if (index % 3) return [];
    const [r, g, b] = shade([positions[index], positions[index + 1], positions[index + 2]]);
    return tint.setRGB(r / 255, g / 255, b / 255, SRGBColorSpace).multiplyScalar(matter.isSeamless ? 1 : 1.25).toArray();
  });
}

/**
 * The solid with its edges and corners polished off. Faces stay flat. Edges borrow
 * the normals of the faces they join, so the light rolls over them as on a round.
 * Group 0 holds the faces and group 1 the edges.
 */
export function createDieGeometry(faces: DieFace[], gem: Gem, matter: Matter) {
  const { uv } = faceAtlas(faces);
  const flat: Buffers = { positions: [], normals: [], uvs: [] };
  const polished: Buffers = { positions: [], normals: [], uvs: [] };
  const insets = faces.map(({
    vertices, center, normal, radius,
  }) => new Map(vertices.map((vertex): [Vector, Corner] => [vertex, {
    position: add(center, scale(subtract(vertex, center), 1 - BEVEL / radius)), normal,
  }])));

  faces.forEach(({ vertices, normal }, index) => {
    const corners = vertices.map((vertex) => insets[index].get(vertex)!);
    corners.slice(2).forEach((_, corner) => {
      addTriangle(flat, [corners[0], corners[corner + 1], corners[corner + 2]], normal, (point) => uv(index, point));
    });
    vertices.forEach((from, corner) => {
      const to = vertices[(corner + 1) % vertices.length];
      const neighbour = faces.findIndex((face, other) => other > index && face.vertices.includes(from) && face.vertices.includes(to));
      if (neighbour < 0) return;
      const outward = add(normal, faces[neighbour].normal);
      const [a, b] = [insets[index].get(from)!, insets[index].get(to)!];
      const [c, d] = [insets[neighbour].get(from)!, insets[neighbour].get(to)!];
      addTriangle(polished, [a, b, c], outward);
      addTriangle(polished, [b, d, c], outward);
    });
  });

  new Set(faces.flatMap(({ vertices }) => vertices)).forEach((vertex) => {
    const outward = unit(vertex);
    const around = insets.flatMap((inset) => inset.get(vertex) ?? []);
    const center = middle(around.map(({ position }) => position));
    const across = unit(subtract(around[0].position, center));
    const along = cross(outward, across);
    const angle = ({ position }: Corner) => {
      const arm = subtract(position, center);
      return Math.atan2(dot(arm, along), dot(arm, across));
    };
    const ring = around.sort((a, b) => angle(a) - angle(b));
    const tip = { position: center, normal: outward };
    ring.forEach((corner, index) => addTriangle(polished, [tip, corner, ring[(index + 1) % ring.length]], outward));
  });

  const count = flat.positions.length / 3;
  const geometry = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute([...flat.positions, ...polished.positions], 3))
    .setAttribute('normal', new Float32BufferAttribute([...flat.normals, ...polished.normals], 3))
    .setAttribute('uv', new Float32BufferAttribute([...flat.uvs, ...polished.uvs], 2))
    .setAttribute('color', new Float32BufferAttribute([...flat.positions.map(() => 1), ...tintEdges(polished.positions, gem, matter)], 3));
  geometry.addGroup(0, count, 0);
  geometry.addGroup(count, polished.positions.length / 3, 1);
  return geometry;
}
