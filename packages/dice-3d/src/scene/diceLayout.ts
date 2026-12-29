import type { TablePoint } from '../model/throwPhysics';
import type { Reach } from './handful';

/** Distance between waiting dice, in die radii. */
const GRID_PITCH = 2.45;
const MAX_DIE_RADIUS = 54;
/** Keeps the dice clear of the edges, where perspective would push them out of view. */
export const TABLE_MARGIN = 1;

/** The visible table, in die radii. `unit` is the size of one radius in pixels. */
export interface TableLayout {
  hexagonal?: boolean;
  unit: number;
  width: number;
  height: number;
  columns: number;
  rows: number;
}

export function layoutTable(width: number, height: number, count: number, size: number, hexagonal = false): TableLayout {
  // Leave the corners free for the sloping sides, including while picking up a handful.
  const gridWidth = hexagonal ? width * 0.65 : width;
  const aspect = Math.min((gridWidth / height) * 1.35, 2.4);
  const columns = Math.min(count, Math.max(1, Math.ceil(Math.sqrt(count * aspect))));
  const rows = Math.ceil(count / columns);
  const unit = Math.max(1, Math.min(
    Math.min(MAX_DIE_RADIUS, Math.min(width, height) * 0.1) * size,
    gridWidth / (columns * GRID_PITCH),
    (height * 0.44) / (rows * GRID_PITCH),
  ));
  return {
    unit, width: width / unit, height: height / unit, columns, rows, hexagonal,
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

/** How far from the middle of the table a die can be carried, lifted and thrown without leaving the view. */
export function handReach({ width, height, hexagonal }: TableLayout): Reach {
  const halfWidth = width / 2 - TABLE_MARGIN;
  const halfHeight = height / 2 - TABLE_MARGIN;
  const slope = hexagonal ? halfWidth / (2 * halfHeight) : 0;
  // Keep a full die radius clear of a sloping wall, measured along its normal.
  return { x: Math.max(0, halfWidth - Math.hypot(1, slope)), y: Math.max(0, halfHeight - 1), slope };
}
