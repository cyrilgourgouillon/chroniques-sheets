import {
  COMPANION_FIELDS, introduced, isSamePortrait, nameOf,
} from '@/shared/sheet/companions';
import { groupFields, parseIndividualFile } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';

/** Why nobody can sit down with what was pasted. */
export type Refusal = 'unreadable' | 'nameless' | 'yourself';
type Invitation = { guest: SheetData; refusal?: undefined } | { guest?: undefined; refusal: Refusal };

/**
 * What a player sends to the others: a sheet with nothing but who the character is, on a single line. Any import
 * understands it.
 */
export const portraitCode = (data: SheetData) => JSON.stringify(groupFields(introduced(data), COMPANION_FIELDS));

/** A chat adds its own marks around what is sent: only the sheet counts. */
const withoutWrapping = (text: string) => text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);

/** Whoever a friend sent: their portrait, or their whole sheet, of which only the portrait is kept. */
export function readInvitation(text: string, own: SheetData): Invitation {
  let sheet: SheetData;
  try {
    sheet = parseIndividualFile(withoutWrapping(text));
  } catch {
    return { refusal: 'unreadable' };
  }
  const guest = introduced(sheet);
  if (!nameOf(guest)) return { refusal: 'nameless' };
  return isSamePortrait(guest, own) ? { refusal: 'yourself' } : { guest };
}
