import type { SheetList } from '../sheet/sheetLists';
import { useListRows } from './useListRows';
import { useListFolding } from './useListFolding';

/** Shared orchestration for a growable list panel: rows and fold-all controls. Panels bring the row renderer and their own filters. */
export function useListPanel(list: SheetList) {
  const rows = useListRows(list);
  const { rowCount } = rows;
  const folding = useListFolding(list, rowCount);

  return {
    ...rows,
    ...folding,
    /** Props shared by `ListFoldControls`. */
    controls: {
      foldedCount: folding.foldedCount,
      rowCount,
      foldAll: folding.foldAll,
      unfoldAll: folding.unfoldAll,
    },
    /** Props shared by every row renderer. */
    rowProps: (index: number) => ({
      index,
      removable: rows.removable,
      isRowEmpty: rows.isRowEmpty,
      removeRow: rows.removeRow,
    }),
  };
}

/** Props every row of a growable list receives. */
export type ListRowProps = ReturnType<ReturnType<typeof useListPanel>['rowProps']>;
