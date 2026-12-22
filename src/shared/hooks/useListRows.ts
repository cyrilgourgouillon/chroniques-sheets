import { useSheet } from '../sheet/SheetContext';
import type { SheetList } from '../sheet/sheetLists';
import {
  isRowEmpty, listRowCount, withRowAdded, withRowRemoved,
} from '../sheet/model/index';

/**
 * Rows of a growable list (see `shared/sheet/sheetLists.ts`). The count is stored as a
 * regular sheet field, so it is saved and exported with everything else.
 */
export function useListRows(list: SheetList) {
  const { data, apply } = useSheet();
  const rowCount = listRowCount(data, list);
  return {
    rowCount,
    /** The last row cannot be removed — a list always keeps one. */
    removable: rowCount > 1,
    isRowEmpty: (row: number) => isRowEmpty(data, list, row),
    addRow: () => apply((current) => withRowAdded(current, list)),
    removeRow: (row: number) => apply((current) => withRowRemoved(current, list, row)),
  };
}
