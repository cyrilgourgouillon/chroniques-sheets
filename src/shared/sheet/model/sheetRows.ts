import type { SheetList } from '../sheetLists';
import type { SheetData } from '../types';

/** Row counts and row shuffling for the sheet's growable lists. */

const MIN_ROWS = 1;
/** A hand-edited or hostile file must not be able to ask for an unbounded render. */
export const MAX_LIST_ROWS = 200;

export const rowCountField = (list: Pick<SheetList, 'key'>) => `${list.key}_lignes`;

/**
 * A stored count wins outright — it is how many rows the player wants, whether
 * that is more or fewer than the list's default size. Sheets saved before a
 * list could grow have no count and fall back to that default. Fractional,
 * exponential and excessive counts are rejected instead of reaching `range()`.
 */
export const listRowCount = (data: SheetData, list: Pick<SheetList, 'key' | 'defaultRows'>) => {
  const raw = data[rowCountField(list)];
  // Only the plain decimal notation is accepted: `1e2` is refused even though
  // `Number` would silently turn it into a valid-looking count.
  if (typeof raw === 'string' && !/^\d+$/u.test(raw)) return list.defaultRows;
  if (typeof raw !== 'string' && typeof raw !== 'number') return list.defaultRows;
  const stored = Number(raw);
  return Number.isSafeInteger(stored) && stored >= MIN_ROWS && stored <= MAX_LIST_ROWS
    ? stored
    : list.defaultRows;
};

/** A row counts as empty when every field is blank (an unticked box included). */
export const isRowEmpty = (data: SheetData, list: SheetList, row: number) => list.rowFields(row).every((key) => {
  const value = data[key];
  if (Array.isArray(value)) return value.every((item) => typeof item === 'string' && !item.trim());
  return !value || value === 'false';
});

export const withRowAdded = (data: SheetData, list: SheetList): SheetData => ({
  ...data,
  [rowCountField(list)]: String(listRowCount(data, list) + 1),
});

/** Rows below `row` slide up one place, and the list loses its last row. */
export const withRowRemoved = (data: SheetData, list: SheetList, row: number): SheetData => {
  const rowCount = listRowCount(data, list);
  const next = { ...data };

  for (let target = row; target < rowCount - 1; target += 1) {
    const sourceFields = list.rowFields(target + 1);
    list.rowFields(target).forEach((key, index) => {
      const source = sourceFields[index];
      if (source in data) next[key] = data[source];
      else delete next[key];
    });
  }
  list.rowFields(rowCount - 1).forEach((key) => delete next[key]);

  next[rowCountField(list)] = String(Math.max(MIN_ROWS, rowCount - 1));
  return next;
};

/**
 * The order of the whole list once `row` has moved to a place among the rows shown.
 * With a filter these are only a part of it: the row lands next to its visible neighbour.
 */
export function orderAfterMove(rowCount: number, shown: readonly number[], row: number, position: number): number[] {
  const others = shown.filter((other) => other !== row);
  const order = Array.from({ length: rowCount }, (_, index) => index).filter((other) => other !== row);
  const [above, below] = [others[position - 1], others[position]];
  let index = order.length;
  if (above !== undefined) index = order.indexOf(above) + 1;
  else if (below !== undefined) index = order.indexOf(below);
  order.splice(index, 0, row);
  return order;
}

/** Reorders whole rows according to their source row indexes. */
export const withRowsReordered = (data: SheetData, list: SheetList, order: number[]): SheetData => {
  const rowCount = listRowCount(data, list);
  if (
    order.length !== rowCount
    || new Set(order).size !== rowCount
    || order.some((row) => !Number.isInteger(row) || row < 0 || row >= rowCount)
  ) {
    throw new Error('Row order must be a permutation of the list rows');
  }

  const next = { ...data };
  order.forEach((sourceRow, targetRow) => {
    const sourceFields = list.rowFields(sourceRow);
    list.rowFields(targetRow).forEach((key, fieldIndex) => {
      const source = sourceFields[fieldIndex];
      if (source in data) next[key] = data[source];
      else delete next[key];
    });
  });
  return next;
};
