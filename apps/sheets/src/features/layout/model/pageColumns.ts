import { readRollExpressions } from '@/features/dice/model';
import { castsSpells } from '@/features/magic/model';
import { classFeatureUsage } from '@/shared/sheet/model/classFeatureUsage';
import { fieldText } from '@/shared/sheet/fieldText';
import { filledRows } from '@/shared/sheet/rowLists';
import { CLASS_FEATURES } from '@/shared/sheet/sheetLists';
import type { TileId, TileLayout } from '@/shared/sheet/tileLayout';
import type { SheetData } from '@/shared/sheet/types';

/**
 * The blocks that fill the two columns of the page. The format knows twelve: the abilities keep the top,
 * the combat figures are in the band, the slots with the spells, and the coins in the bag.
 */
export const COLUMN_BLOCKS = ['armes', 'capacites', 'sorts', 'equipement', 'header', 'maitrises', 'quetes', 'notes'] as const;
export type ColumnBlock = typeof COLUMN_BLOCKS[number];
export const COLUMN_SIDES = ['left', 'right'] as const;
export type ColumnSide = typeof COLUMN_SIDES[number];
export type PageColumns = Record<ColumnSide, ColumnBlock[]>;

const isColumnBlock = (id: TileId): id is ColumnBlock => COLUMN_BLOCKS.some((block) => block === id);

/** Lines a text takes in a column. */
const linesOf = (data: SheetData, ...fields: string[]) => fields.reduce((sum, field) => {
  const text = fieldText(data[field]).trim();
  return text ? sum + 1 + text.length / 62 + text.split('\n').length / 2 : sum;
}, 0);

/** The likely height of a block, in lines. It only has to be fair, not exact. */
function weigh(data: SheetData, block: ColumnBlock) {
  switch (block) {
    case 'armes': return 3 + Math.ceil(filledRows(data, 'armes').length / 2) * 7;
    case 'capacites': {
      const rows = filledRows(data, 'capacites');
      const active = rows.filter(({ row }) => classFeatureUsage(data, row) || readRollExpressions(data, CLASS_FEATURES.field(row, 'jets')).length);
      return 3 + Math.ceil(active.length / 2) * 5 + (rows.length - active.length) * 0.8;
    }
    case 'sorts': return castsSpells(data) ? 14 + filledRows(data, 'sorts').length * 2.7 : 0;
    case 'equipement': return 6 + filledRows(data, 'inventaire').length * 1.6 + filledRows(data, 'liens_magiques').length + linesOf(data, 'equipement') / 1.6;
    case 'quetes': return 3 + filledRows(data, 'quetes').length * 2.4;
    case 'notes': return 2 + linesOf(data, 'notes') / 1.6;
    case 'header': return 2 + linesOf(data, 'apparence', 'trait_personnalite', 'ideal', 'lien', 'defaut') / 1.4;
    default: return 6;
  }
}

/**
 * The two columns of a sheet. The blocks that older versions laid over the whole width go, in order,
 * to the column with the most room left.
 */
export function fillColumns(data: SheetData, layout: TileLayout): PageColumns {
  const columns: PageColumns = { left: layout.left.filter(isColumnBlock), right: layout.right.filter(isColumnBlock) };
  const heights = { left: 0, right: 0 };
  COLUMN_SIDES.forEach((side) => { heights[side] = columns[side].reduce((sum, block) => sum + weigh(data, block), 0); });
  [...layout.top, ...layout.bottom].filter(isColumnBlock).forEach((block) => {
    const side = heights.left <= heights.right ? 'left' : 'right';
    columns[side].push(block);
    heights[side] += weigh(data, block);
  });
  return columns;
}

export interface FixedParts {
  /** Abilities and skills, at the top and on the side. */
  checks: boolean;
  /** The coins, inside the bag. */
  coins: boolean;
}

/** The same page in the words of the format, the older blocks beside those that now hold them. */
export function layoutOfColumns({ left, right }: PageColumns, { checks, coins }: FixedParts): TileLayout {
  const expand = (block: ColumnBlock): TileId[] => {
    if (block === 'sorts') return ['emplacements_sorts', 'sorts'];
    return block === 'equipement' && coins ? ['equipement', 'pieces'] : [block];
  };
  return {
    top: checks ? ['caracteristiques'] : [], left: ['combat', ...left.flatMap(expand)], right: right.flatMap(expand), bottom: [],
  };
}

export const hiddenBlocks = ({ left, right }: PageColumns) => COLUMN_BLOCKS.filter((block) => !left.includes(block) && !right.includes(block));

/** The story of the character can move, not disappear: older versions always show it. */
export const canHide = (block: ColumnBlock) => block !== 'header';

export function hideBlock(columns: PageColumns, block: ColumnBlock): PageColumns {
  if (!canHide(block)) return columns;
  return { left: columns.left.filter((other) => other !== block), right: columns.right.filter((other) => other !== block) };
}

/** Puts a block at a place counted among the others, from wherever it was, hidden included. */
export function placeBlock(columns: PageColumns, block: ColumnBlock, side: ColumnSide, index: number): PageColumns {
  const next = { left: columns.left.filter((other) => other !== block), right: columns.right.filter((other) => other !== block) };
  next[side].splice(Math.max(0, Math.min(index, next[side].length)), 0, block);
  return COLUMN_SIDES.every((name) => next[name].join() === columns[name].join()) ? columns : next;
}

export type Direction = 'up' | 'down' | 'left' | 'right';

/** One step with an arrow key. */
export function nudgeBlock(columns: PageColumns, block: ColumnBlock, direction: Direction): PageColumns {
  const side = COLUMN_SIDES.find((name) => columns[name].includes(block));
  if (!side) return columns;
  const index = columns[side].indexOf(block);
  if (direction === 'left' || direction === 'right') return direction === side ? columns : placeBlock(columns, block, direction, index);
  const target = index + (direction === 'up' ? -1 : 1);
  return target < 0 || target >= columns[side].length ? columns : placeBlock(columns, block, side, target);
}
