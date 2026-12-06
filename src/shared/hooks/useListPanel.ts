import { range } from '../utils/range';
import { useListRows } from './useListRows';
import { useListFolding } from './useListFolding';

/**
 * Shared orchestration for a growable list panel: rows, fold-all controls and
 * ordering. Panels only provide the row renderer and their own filters.
 */
export function useListPanel(list) {
  const rows = useListRows(list);
  const { rowCount } = rows;
  const folding = useListFolding(list, rowCount);

  return {
    ...rows,
    ...folding,
    /** Rows to render, replaced by the pending order while reordering. */
    displayRows: (visible = range(rowCount)) => (rows.isOrdering ? rows.order : visible),
    /** Props shared by `ListFoldControls`. */
    controls: {
      foldedCount: folding.foldedCount,
      rowCount,
      foldAll: folding.foldAll,
      unfoldAll: folding.unfoldAll,
      isOrdering: rows.isOrdering,
      onStartOrdering: rows.startOrdering,
      onSaveOrdering: rows.saveOrdering,
      onCancelOrdering: rows.cancelOrdering,
    },
    /** Props shared by every row renderer (ordering/remove/fold). */
    rowProps: (index, position) => ({
      index,
      position,
      rowCount,
      isOrdering: rows.isOrdering,
      moveRow: rows.moveRow,
      removable: rows.removable,
      isRowEmpty: rows.isRowEmpty,
      removeRow: rows.removeRow,
    }),
  };
}
