import type { SheetData } from '@/shared/sheet/types';
import { SPELLS } from '../../../shared/sheet/sheetLists';

/** Old sheets used spell level 0 to mean cantrip; retain that meaning until changed explicitly. */
export const isCantrip = (data: SheetData, row: number) => {
  const flag = data[SPELLS.field(row, 'cantrip')];
  if (flag !== undefined) return flag === 'true';
  return String(data[SPELLS.field(row, 'niveau')] ?? '') === '0';
};
