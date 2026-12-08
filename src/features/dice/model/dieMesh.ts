export type Vector = [number, number, number];

export interface DieFace {
  vertices: Vector[];
  center: Vector;
  normal: Vector;
  right: Vector;
  up: Vector;
  radius: number;
  bevelNormals: Vector[];
}

export const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const subtract = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = ([x, y, z]: Vector, factor: number): Vector => [x * factor, y * factor, z * factor];
export const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const length = (point: Vector) => Math.hypot(...point);
export const unit = (point: Vector) => scale(point, 1 / length(point));

const EPSILON = 1e-6;
const PHI = (1 + Math.sqrt(5)) / 2;
const SIGNS = [-1, 1];
const cube: Vector[] = SIGNS.flatMap((x) => SIGNS.flatMap((y) => SIGNS.map((z): Vector => [x, y, z])));
const icosahedron: Vector[] = SIGNS.flatMap((a) => SIGNS.flatMap((b): Vector[] => [
  [0, a, b * PHI], [b * PHI, 0, a], [a, b * PHI, 0],
]));

function describeFace(points: Vector[], normal: Vector): DieFace {
  const center = scale(points.reduce<Vector>((total, point) => [
    total[0] + point[0], total[1] + point[1], total[2] + point[2],
  ], [0, 0, 0]), 1 / points.length);
  const up = unit(subtract(points[0], center));
  const right = cross(up, normal);
  const angle = (point: Vector) => {
    const relative = subtract(point, center);
    return Math.atan2(dot(relative, up), dot(relative, right));
  };
  const vertices = points.sort((a, b) => angle(a) - angle(b));
  const radius = Math.min(...vertices.map((point, index) => {
    const edge = subtract(vertices[(index + 1) % vertices.length], point);
    return length(cross(subtract(center, point), edge)) / length(edge);
  }));
  const bevelNormals = vertices.map((point, index) => {
    const edge = subtract(vertices[(index + 1) % vertices.length], point);
    const outward = scale(unit(cross(edge, normal)), 0.78);
    return unit([normal[0] + outward[0], normal[1] + outward[1], normal[2] + outward[2]]);
  });
  return {
    vertices, center, normal, right, up, radius, bevelNormals,
  };
}

/** Collect coplanar vertices on each supporting plane of a small convex solid. */
function hull(points: Vector[]): DieFace[] {
  const faces = new Map<string, DieFace>();
  points.forEach((a, i) => points.slice(i + 1).forEach((b, offset) => {
    points.slice(i + offset + 2).forEach((c) => {
      const direction = cross(subtract(b, a), subtract(c, a));
      if (length(direction) < EPSILON) return;
      const normal = unit(dot(direction, a) < 0 ? scale(direction, -1) : direction);
      const distances = points.map((point) => dot(normal, subtract(point, a)));
      if (distances.some((distance) => distance > EPSILON)) return;
      const indices = distances.flatMap((distance, index) => (Math.abs(distance) < EPSILON ? [index] : []));
      const key = indices.join(',');
      if (!faces.has(key)) faces.set(key, describeFace(indices.map((index) => points[index]), normal));
    });
  }));
  return [...faces.values()];
}

/** A dual exchanges each face for a vertex, scaled by its distance to the origin. */
const dual = (points: Vector[]) => hull(points).map(({ normal, center }) => scale(normal, 1 / dot(normal, center)));

const antiprism: Vector[] = Array.from({ length: 10 }, (_, index) => {
  const angle = index * (Math.PI / 5);
  // The dual at this height gives the compact profile of a tabletop d10.
  return [Math.cos(angle), Math.sin(angle), SIGNS[index % 2] * 0.72];
});

const solids = {
  4: cube.filter(([x, y, z]) => x * y * z > 0),
  6: cube,
  8: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as Vector[],
  10: dual(antiprism),
  12: dual(icosahedron),
  20: icosahedron,
};

const meshes = new Map<number, DieFace[]>();
let d10Digits: number[];

export function getDieMesh(sides: number, value: number) {
  const shape = Object.hasOwn(solids, sides) ? sides : 20;
  const points = solids[shape];
  if (!meshes.has(shape)) {
    const radius = Math.max(...points.map(length));
    const faces = hull(points.map((point) => scale(point, 1 / radius)));
    if (shape === 6) {
      // On a cube, orient the numeral to an edge of the square instead of a corner.
      faces.forEach((face) => {
        const up = unit(subtract(face.up, face.right));
        Object.assign(face, { up, right: cross(up, face.normal) });
      });
    }
    if (shape === 10) {
      d10Digits = Array<number>(faces.length).fill(-1);
      let digit = 0;
      faces.forEach((face, index) => {
        // Align the engraving to the long axis of each kite.
        const tip = face.vertices.reduce((a, b) => (Math.abs(a[2]) > Math.abs(b[2]) ? a : b));
        const up = unit(subtract(tip, face.center));
        Object.assign(face, { up, right: cross(up, face.normal) });
        if (d10Digits[index] >= 0) return;
        const opposite = faces.findIndex(({ normal }) => dot(normal, face.normal) < -1 + EPSILON);
        d10Digits[index] = digit;
        d10Digits[opposite] = 9 - digit;
        digit += 1;
      });
    }
    meshes.set(shape, faces);
  }
  const faces = meshes.get(shape)!;
  if (shape === 10) {
    return { faces, labels: d10Digits.map(String), faceIndex: d10Digits.indexOf(value % 10) };
  }
  const faceIndex = Math.min(faces.length - 1, Math.ceil((value / sides) * faces.length) - 1);
  const labels = faces.map((_, index) => {
    if (index === faceIndex) return String(value);
    return String(Math.ceil(((index + 1) / faces.length) * sides));
  });
  return { faces, labels, faceIndex };
}
