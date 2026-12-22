import { useSheet } from '../sheet/SheetContext';
import type { SheetList } from '../sheet/sheetLists';
import { range } from '../utils/range';

export function useListFolding(list: SheetList, rowCount: number) {
  const { data, apply } = useSheet();
  const foldField = (row: number) => list.field(row, 'replie');
  const foldedCount = range(rowCount).filter((row) => data[foldField(row)] === 'true').length;
  const setAllFolded = (folded: boolean) => apply((current) => ({
    ...current,
    ...Object.fromEntries(range(rowCount).map((row) => [foldField(row), String(folded)])),
  }));

  return {
    foldedCount,
    foldAll: () => setAllFolded(true),
    unfoldAll: () => setAllFolded(false),
  };
}
