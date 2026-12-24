import { range } from '@/shared/utils/range';
import { filledRows } from '../rowLists';
import { CLASS_FEATURES, SPELLS, WEAPONS } from '../sheetLists';
import { DEFAULT_TILE_LAYOUT } from '../tileLayout';
import type { SheetData } from '../types';
import { listRowCount } from './sheetRows';

/** The version that puts away the rows that are not kept at hand. The ones before it only left them out of a summary. */
const PUTS_AWAY_SINCE = 6;
/** When it came out: whatever was last saved before that was saved by an older one. */
const CAME_OUT = Date.parse('2026-12-22T16:41:28Z');

export const isOlderVersion = (version: unknown) => Number.parseInt(String(version), 10) < PUTS_AWAY_SINCE;
export const isOlderSave = (updatedAt: string) => Date.parse(updatedAt) < CAME_OUT;

const isObject = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);

/** The weapons, the features and the spells that the page would leave out come back to it, when they hold something. */
function withBlocksShown(data: SheetData): SheetData {
  const { tile_layout: layout } = data;
  if (!isObject(layout)) return data;
  const shown = Object.values(layout).flatMap((tiles) => (Array.isArray(tiles) ? tiles : []));
  const missing = (['armes', 'capacites', 'sorts'] as const).filter((block) => !shown.includes(block) && filledRows(data, block).length > 0);
  if (!missing.length) return data;
  const next = { ...layout };
  missing.forEach((block) => {
    const side = DEFAULT_TILE_LAYOUT.left.includes(block) ? 'left' : 'right';
    const tiles = next[side];
    next[side] = [...(Array.isArray(tiles) ? tiles : []), block];
  });
  return { ...data, tile_layout: next };
}

/** What folds a row: out of the combat summary, which would now put it away at the end of its block, or folded where it was. */
const FOLDS = { combat: 'false', replie: 'true' };

/**
 * A sheet from before 6.0, with all of its weapons, features and spells unfolded and in sight. Gives the same sheet back
 * when nothing changes.
 */
export function withRowsShown(data: SheetData): SheetData {
  const folded = [WEAPONS, CLASS_FEATURES, SPELLS].flatMap((list) => range(listRowCount(data, list)).flatMap((row) => (
    Object.entries(FOLDS).flatMap(([column, value]) => (data[list.field(row, column)] === value ? [list.field(row, column)] : []))
  )));
  if (!folded.length) return withBlocksShown(data);
  const next = { ...data };
  folded.forEach((field) => delete next[field]);
  return withBlocksShown(next);
}
