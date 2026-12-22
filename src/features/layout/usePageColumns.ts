import { useState } from 'react';
import { useTileLayoutOf } from '@/shared/hooks/useTileLayout';
import type { SheetData } from '@/shared/sheet/types';
import { fillColumns, type PageColumns } from './model/pageColumns';

/** Worked out once for each layout: a block must not jump to the other column while the player types. */
export function usePageColumns(data: SheetData): PageColumns {
  const layout = useTileLayoutOf(data);
  const [filled, setFilled] = useState(() => ({ layout, columns: fillColumns(data, layout) }));
  if (filled.layout === layout) return filled.columns;
  const next = { layout, columns: fillColumns(data, layout) };
  setFilled(next);
  return next.columns;
}
