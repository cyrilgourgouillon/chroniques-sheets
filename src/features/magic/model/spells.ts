import { SPELLS } from '../../../shared/sheet/sheetLists';
import type { SheetData } from '../../../shared/sheet/types';

export const spellRollExpressions = (data: SheetData, row: number): string[] => {
  const value: unknown = data[SPELLS.field(row, 'jets')];
  return Array.isArray(value) ? value.filter((expression) => typeof expression === 'string') : [];
};

/** Old sheets used spell level 0 to mean cantrip; retain that meaning until changed explicitly. */
export const isCantrip = (data, row) => {
  const flag = data[SPELLS.field(row, 'cantrip')];
  if (flag !== undefined) return flag === 'true';
  return String(data[SPELLS.field(row, 'niveau')] ?? '') === '0';
};
