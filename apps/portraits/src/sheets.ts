import { readPortrait, type Language } from '@chroniques/portrait';
import { settledGuest, type Guest } from '@chroniques/portrait/crowd';

/** Where Sheets keeps its characters. Online, the applications share the storage of one address. */
const SHEETS = 'perso_characters';

/**
 * The characters of Sheets in this browser, to be welcomed in one click. They are read and never written: they belong
 * to Sheets. Nobody is there when Sheets was never opened, or when each application was installed on its own and the
 * system keeps them apart. A portrait can still be pasted then.
 */
export function charactersOfSheets(language: Language): Guest[] {
  try {
    const { characters } = JSON.parse(localStorage.getItem(SHEETS) ?? '{}');
    return Object.values(characters ?? {}).flatMap((entry) => {
      const fields = readPortrait(entry);
      return fields && (fields.nom_personnage || fields.classe) ? [settledGuest(fields, language)] : [];
    });
  } catch { return []; }
}
