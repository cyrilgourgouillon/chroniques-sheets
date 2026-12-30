import { readPortrait, type Language } from '@chroniques/portrait';
import { settledGuest, type Guest } from '@chroniques/portrait/crowd';

/** A chat adds its own marks around what is sent: only the sheet counts. */
const withoutWrapping = (text: string) => text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);

/** Somebody from what was copied in Sheets, or from the file of a sheet. Null when there is nobody in it. */
export function readGuest(text: string, language: Language): Guest | null {
  try {
    const fields = readPortrait(JSON.parse(withoutWrapping(text)));
    return fields && settledGuest(fields, language);
  } catch { return null; }
}
