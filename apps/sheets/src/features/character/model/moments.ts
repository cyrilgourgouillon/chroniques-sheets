import { fieldText } from '@/shared/sheet/fieldText';
import { readHitPoints, type SheetHistoryEntry } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import { restOf } from './rest';

/** What a change of the sheet makes the character go through. */
export type Moment = 'night' | 'fall' | 'waking' | 'blow' | 'healing';

const isFilled = (data: SheetData) => fieldText(data.points_vie_actuel).trim() !== '';

/** `data` is the sheet right after the change. */
export function momentOf({
  before, label, mergeKey, changes,
}: SheetHistoryEntry<SheetData>, data: SheetData): Moment | null {
  if (restOf(mergeKey) === 'long') return 'night';
  // Another sheet, or a level more: these points were neither lost nor healed.
  if (label || changes.some(({ field }) => field === 'niveau') || !isFilled(before) || !isFilled(data)) return null;
  const [was, is] = [readHitPoints(before), readHitPoints(data)];
  if (was.current > 0 && is.current === 0) return 'fall';
  if (was.current === 0 && is.current > 0) return 'waking';
  if (is.current + is.temporary < was.current + was.temporary) return 'blow';
  return is.current > was.current ? 'healing' : null;
}
