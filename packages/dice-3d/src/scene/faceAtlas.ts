import {
  add, dot, scale, subtract, type DieFace, type Vector,
} from '../model/dieMesh';

/** Pixels of the square cell each face is painted in. */
export const CELL_SIZE = 192;
/** Leaves a gutter around each face so neighbouring cells do not bleed into it when scaled down. */
const FACE_REACH = 0.94;

/** Largest distance from the center of a face to one of its corners. */
const faceReach = ({ vertices, center }: DieFace) => Math.max(...vertices.map((vertex) => {
  const arm = subtract(vertex, center);
  return Math.sqrt(dot(arm, arm));
}));

/** One square cell per face, and the way from a point of the face to its pixel and back. */
export function faceAtlas(faces: DieFace[]) {
  const columns = Math.ceil(Math.sqrt(faces.length));
  const rows = Math.ceil(faces.length / columns);
  const width = columns * CELL_SIZE;
  const height = rows * CELL_SIZE;
  const zooms = faces.map((face) => (CELL_SIZE / 2 / faceReach(face)) * FACE_REACH);
  const cell = (index: number): [number, number] => [(index % columns) * CELL_SIZE, Math.floor(index / columns) * CELL_SIZE];
  const pixel = (index: number, point: Vector): [number, number] => {
    const { center, right, up } = faces[index];
    const [left, top] = cell(index);
    const arm = subtract(point, center);
    return [
      left + CELL_SIZE / 2 + dot(arm, right) * zooms[index],
      top + CELL_SIZE / 2 - dot(arm, up) * zooms[index],
    ];
  };
  return {
    width,
    height,
    cell,
    pixel,
    uv: (index: number, point: Vector): [number, number] => {
      const [x, y] = pixel(index, point);
      return [x / width, 1 - y / height];
    },
    /** The point of the face plane at `x`, `y`, from 0 to 1 across the cell. */
    point: (index: number, x: number, y: number): Vector => {
      const { center, right, up } = faces[index];
      const reach = CELL_SIZE / zooms[index];
      return add(center, add(scale(right, (x - 0.5) * reach), scale(up, (0.5 - y) * reach)));
    },
  };
}
