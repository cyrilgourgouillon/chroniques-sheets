import { listRowCount, withRowAdded } from '@/shared/sheet/model';
import { LIST_TARGETS, listField, type AddListKey } from './listTargets';

export type { AddListKey } from './listTargets';

export type RowAddition = {
  listKey: AddListKey;
  /** Zero-based row that receives the new content. */
  row: number;
  fields: Record<string, string>;
  /** Field the UI should scroll to and focus after the row renders. */
  focusField: string;
};

/**
 * Appends to a list of the current sheet. The row is appended through
 * `withRowAdded`, and the prefilled title/quantity are written into that row.
 * No DOM lookup, animation-frame polling or button-label matching is involved.
 */
export function appendRowForTarget(
  data: Record<string, unknown>,
  listKey: AddListKey,
  title: string,
  quantity?: number,
): { data: Record<string, unknown>; addition: RowAddition } {
  const target = LIST_TARGETS[listKey];
  const { list } = target;
  const row = listRowCount(data, list);
  const withRow = withRowAdded(data, list);
  const fields: Record<string, string> = {};
  if (title) fields[listField(list, row, target.titleField)] = title;
  if (quantity !== undefined && 'quantityField' in target && target.quantityField) {
    fields[list.field(row, target.quantityField)] = String(quantity);
  }
  return {
    data: { ...withRow, ...fields },
    addition: {
      listKey,
      row,
      fields,
      focusField: listField(list, row, target.titleField),
    },
  };
}
