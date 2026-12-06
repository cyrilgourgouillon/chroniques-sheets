import { useMemo } from 'react';
import { useSheet } from '../sheet/SheetContext';
import { normalizeTileLayout } from '../sheet/tileLayout';

/** Current tile layout, read from the sheet's structured settings. */
export function useTileLayout() {
  const { data } = useSheet();
  return useMemo(
    () => normalizeTileLayout(data.tile_layout, data.tile_order, data.tile_sides, data.tile_widths),
    [data.tile_layout, data.tile_order, data.tile_sides, data.tile_widths],
  );
}
