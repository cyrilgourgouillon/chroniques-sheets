import { parseSheet, serializeSheet } from './sheetSerializer';

export const STORAGE_KEY = 'perso_sheet';
/** Kept before the next valid save overwrites an unreadable payload. */
export const CORRUPT_STORAGE_KEY = 'perso_sheet_corrompu';

export type StorageRead =
  | { kind: 'empty'; sheet: Record<string, never> }
  | { kind: 'ok'; sheet: Record<string, unknown>; raw: string }
  | { kind: 'corrupt'; sheet: Record<string, never>; raw: string; preserved: boolean };

const storage = () => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

/**
 * Moves an unreadable payload aside so a later valid save cannot erase the only
 * copy of a damaged sheet. The quarantine itself must never break startup.
 */
const quarantineCorruptSheet = (raw: string) => {
  try {
    const target = storage();
    if (!target) return false;
    if (target.getItem(CORRUPT_STORAGE_KEY) === null) target.setItem(CORRUPT_STORAGE_KEY, raw);
    return true;
  } catch {
    return false;
  }
};

/** Distinguishes an absent save from one whose raw payload must be recovered. */
export const readStorage = (): StorageRead => {
  const target = storage();
  if (!target) return { kind: 'empty', sheet: {} };
  let raw: string | null;
  try {
    raw = target.getItem(STORAGE_KEY);
  } catch {
    return { kind: 'empty', sheet: {} };
  }
  if (raw === null || raw.trim() === '') return { kind: 'empty', sheet: {} };
  try {
    return { kind: 'ok', sheet: parseSheet(raw), raw };
  } catch {
    return {
      kind: 'corrupt',
      sheet: {},
      raw,
      preserved: quarantineCorruptSheet(raw),
    };
  }
};

/** Returns an empty sheet when nothing is stored or the payload is unreadable. */
export const readStoredSheet = (): Record<string, unknown> => readStorage().sheet;

/** Returns `true` when the sheet reached local storage (it can be full or unavailable). */
export const writeStoredSheet = (data: Record<string, unknown>) => {
  try {
    const target = storage();
    if (!target) return false;
    target.setItem(STORAGE_KEY, serializeSheet(data));
    return true;
  } catch {
    return false;
  }
};
