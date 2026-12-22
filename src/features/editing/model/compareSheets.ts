import type { SheetData } from '@/shared/sheet/types';

export interface SheetComparison {
  label: string;
  before: string;
  after: string;
}

/** What differs between two states of a sheet, one value at a time. Nothing when it stays the same. */
export const compareSheets = (data: SheetData, next: SheetData) => (label: string, read: (sheet: SheetData) => string): SheetComparison[] => {
  const [before, after] = [read(data), read(next)];
  return before === after ? [] : [{ label, before, after }];
};
