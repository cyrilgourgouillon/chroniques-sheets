import { useMemo } from 'react';
import { useSheet } from '../sheet/SheetContext';
import { normalizeTileLayout } from '../sheet/tileLayout';
import type { SheetData } from '../sheet/types';

export function useTileLayoutOf(data: SheetData) {
  return useMemo(
    () => normalizeTileLayout(data.tile_layout, data.tile_order, data.tile_sides, data.tile_widths),
    [data.tile_layout, data.tile_order, data.tile_sides, data.tile_widths],
  );
}

/** Current tile layout, read from the sheet's structured settings. */
export const useTileLayout = () => useTileLayoutOf(useSheet().data);
