import { characterLevel } from '@/features/character/model';
import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';
import { normalized } from '@/shared/utils/normalized';

const USUAL_LIMIT = 3;
/** Artificers bond with more items than anyone else. */
const ARTIFICER_LIMITS: readonly [level: number, limit: number][] = [[18, 6], [14, 5], [10, 4]];

/** How many magic items the character can be bound to at once. */
export function attunementLimit(data: SheetData) {
  if (!normalized(fieldText(data.classe)).trim().startsWith('artific')) return USUAL_LIMIT;
  return ARTIFICER_LIMITS.find(([level]) => characterLevel(data) >= level)?.[1] ?? USUAL_LIMIT;
}
