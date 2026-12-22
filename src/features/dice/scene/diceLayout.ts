import type { TablePoint } from '../model/throwPhysics';

/** Distance between waiting dice, then between the dice held in one hand, in die radii. */
const GRID_PITCH = 2.45;
const HELD_PITCH = 2.1;
const MAX_DIE_RADIUS = 54;
/** Keeps the dice clear of the edges, where perspective would push them out of view. */
export const TABLE_MARGIN = 1;

/** The visible table, in die radii. `unit` is the size of one radius in pixels. */
export interface TableLayout {
  unit: number;
  width: number;
  height: number;
  columns: number;
  rows: number;
}

export function layoutTable(width: number, height: number, count: number, size: number): TableLayout {
  const aspect = Math.min((width / height) * 1.35, 2.4);
  const columns = Math.min(count, Math.max(1, Math.ceil(Math.sqrt(count * aspect))));
  const rows = Math.ceil(count / columns);
  const unit = Math.max(1, Math.min(
    Math.min(MAX_DIE_RADIUS, Math.min(width, height) * 0.1) * size,
    width / (columns * GRID_PITCH),
    (height * 0.44) / (rows * GRID_PITCH),
  ));
  return {
    unit, width: width / unit, height: height / unit, columns, rows,
  };
}

/** Centered rows of dice, from the top left. */
export function restingSpots(count: number, { columns, rows }: TableLayout): TablePoint[] {
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const rowSize = Math.min(columns, count - row * columns);
    return {
      x: ((index % columns) - (rowSize - 1) / 2) * GRID_PITCH,
      y: ((rows - 1) / 2 - row) * GRID_PITCH,
    };
  });
}

/** The whole roll follows the held die, close together and without leaving the table. */
export function heldSpots(spots: TablePoint[], held: number, offset: TablePoint, { width, height }: TableLayout): TablePoint[] {
  const cluster = spots.map(({ x, y }) => ({
    x: ((x - spots[held].x) * HELD_PITCH) / GRID_PITCH,
    y: ((y - spots[held].y) * HELD_PITCH) / GRID_PITCH,
  }));
  const place = (axis: 'x' | 'y', size: number) => {
    const reach = size / 2 - TABLE_MARGIN - 1;
    const positions = cluster.map((spot) => spot[axis]);
    const lowest = -reach - Math.min(...positions);
    const highest = reach - Math.max(...positions);
    return Math.max(lowest, Math.min(highest, spots[held][axis] + offset[axis]));
  };
  const x = place('x', width);
  const y = place('y', height);
  return cluster.map((spot) => ({ x: x + spot.x, y: y + spot.y }));
}
