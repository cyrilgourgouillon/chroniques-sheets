import type { SheetData } from '@/shared/sheet/types';

export const hasInspiration = (data: SheetData) => data.inspiration === 'true';

export const withInspiration = (data: SheetData, has: boolean): SheetData => ({ ...data, inspiration: String(has) });
