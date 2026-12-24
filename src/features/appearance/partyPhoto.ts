import type { SheetData } from '@/shared/sheet/types';
import { readLook } from './avatarLook';
import type { CatLook } from './pixels/cat';
import { CLINKS } from './pixels/party/cheers';
import { setUpParty, type PlaceName } from './pixels/party/party';
import { BEST_MOMENTS } from './stillOf';

/** Whatever happens to them on their sheet, they are all well tonight. */
export const atEase = (sheet: SheetData) => ({ ...readLook(sheet), health: 'well' as const, conditions: [] });

/** Everybody at their best, all together: the mugs have just met, and nobody has their eyes shut. */
export const photoOf = (people: readonly SheetData[], place: PlaceName, cat: CatLook | null) => setUpParty(people.map(atEase), place)({
  tick: place === 'inn' ? BEST_MOMENTS.snow : BEST_MOMENTS[place], sinceToast: CLINKS + 2, toasting: 'all', cat,
});
