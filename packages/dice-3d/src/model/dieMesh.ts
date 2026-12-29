export type Vector = [number, number, number];

export interface DieFace {
  vertices: Vector[];
  center: Vector;
  normal: Vector;
  right: Vector;
  up: Vector;
  radius: number;
}

export const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const add = (a: Vector, b: Vector): Vector => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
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
  return {
    vertices, center, normal, right, up, radius,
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

/** They would all fit in the same ball. The d12 fills more of it than the d20, and would look like the largest of the box: it is a little smaller, as real ones are. */
const SIZES: Readonly<Partial<Record<number, number>>> = { 12: 0.9 };

const meshes = new Map<number, DieFace[]>();

// Fixed layouts in hull order. The numbered cube is right-handed, and the d8,
// d10, d12 and d20 follow physical Chessex configurations catalogued by Alea Kybos.
// On the d4, each number identifies the vertex opposite the corresponding face.
const faceValues: Readonly<Partial<Record<number, readonly number[]>>> = {
  4: [1, 2, 3, 4],
  6: [3, 2, 1, 6, 5, 4],
  8: [8, 5, 2, 3, 6, 7, 4, 1],
  10: [2, 9, 6, 5, 8, 4, 0, 1, 7, 3],
  12: [1, 4, 2, 6, 3, 5, 8, 10, 7, 12, 9, 11],
  20: [1, 7, 13, 15, 5, 19, 17, 3, 9, 11, 6, 4, 14, 12, 18, 2, 10, 16, 8, 20],
};

/** The set holds these solids. Any other die, such as a d7, borrows the shape of the d20. */
export const isStandardDie = (sides: number): sides is keyof typeof solids => Object.hasOwn(solids, sides);

export function getDieMesh(sides: number, value: number) {
  const shape = isStandardDie(sides) ? sides : 20;
  const points = solids[shape];
  if (!meshes.has(shape)) {
    const radius = Math.max(...points.map(length));
    const faces = hull(points.map((point) => scale(point, (SIZES[shape] ?? 1) / radius)));
    if (shape === 6) {
      // On a cube, orient the numeral to an edge of the square instead of a corner.
      faces.forEach((face) => {
        const up = unit(subtract(face.up, face.right));
        Object.assign(face, { up, right: cross(up, face.normal) });
      });
    }
    if (shape === 8 || shape === 10) {
      faces.forEach((face) => {
        // Point the engraving toward the pole of the face's half of the die.
        const tip = face.vertices.reduce((a, b) => (Math.abs(a[2]) > Math.abs(b[2]) ? a : b));
        const up = unit(subtract(tip, face.center));
        Object.assign(face, { up, right: cross(up, face.normal) });
      });
    }
    meshes.set(shape, faces);
  }
  const faces = meshes.get(shape)!;
  const values = faceValues[sides] ?? [];
  const faceIndex = values.indexOf(sides === 10 ? value % 10 : value);
  return { faces, labels: values.map(String), faceIndex };
}

/** Rotate one face onto another by a symmetry of the whole solid. */
export function mountDieFace(from: DieFace, to: DieFace, kite = false) {
  const frame = (face: DieFace) => {
    // Kites require matching the long-axis tips. Regular faces can use any corner.
    const up = kite ? face.up : unit(subtract(face.vertices[0], face.center));
    return { up, right: cross(up, face.normal), normal: face.normal };
  };
  const source = frame(from);
  const target = frame(to);
  return (point: Vector): Vector => {
    const x = dot(point, source.right);
    const y = dot(point, source.up);
    const z = dot(point, source.normal);
    return [
      x * target.right[0] + y * target.up[0] + z * target.normal[0],
      x * target.right[1] + y * target.up[1] + z * target.normal[1],
      x * target.right[2] + y * target.up[2] + z * target.normal[2],
    ];
  };
}

export function percentileDigits(value: number) {
  const digits = value % 100;
  return [Math.floor(digits / 10), digits % 10] as const;
}

/** A top-read d4 repeats each vertex number on the three faces that meet there. */
export function tetrahedronVertexLabels(faces: DieFace[], labels: string[], face: DieFace) {
  return face.vertices.map((vertex) => labels[faces.findIndex(({ vertices }) => !vertices.includes(vertex))]);
}
