import type { CharacterEntry } from '@/shared/sheet/model';

/** The copies are files on this device: this browser alone knows of them. */
const STORAGE_KEY = 'chroniques-copies';
const DAY = 86_400_000;
/** A sheet that has changed is reminded once its last copy is that old. */
export const COPY_LASTS = 30 * DAY;
/** « Later » is a week. */
export const LATER = 7 * DAY;

export interface Copies {
  /** When each character was last copied. */
  characters: Readonly<Record<string, number>>;
  /** Not before this moment. */
  askAfter: number;
}

export function normalizeCopies(stored: unknown): Copies {
  const { characters, askAfter } = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>;
  return {
    characters: Object.fromEntries(Object.entries(characters && typeof characters === 'object' ? characters : {})
      .filter((entry): entry is [string, number] => Number.isFinite(entry[1]))),
    askAfter: typeof askAfter === 'number' && Number.isFinite(askAfter) ? askAfter : 0,
  };
}

/** The characters whose latest adventures only exist in this browser, for too long already. */
export function charactersToCopy(characters: readonly CharacterEntry[], { characters: copied, askAfter }: Copies, now: number) {
  if (now < askAfter) return [];
  return characters.filter(({ id, createdAt, updatedAt }) => {
    const last = copied[id] ?? 0;
    return Date.parse(updatedAt) > last && now - (last || Date.parse(createdAt)) > COPY_LASTS;
  });
}

export function readCopies(): Copies {
  try {
    return normalizeCopies(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'));
  } catch {
    return normalizeCopies(null);
  }
}

function write(copies: Copies) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(copies));
  } catch {
    // Reminded a little too early, at worst.
  }
}

export function markCopied(ids: readonly string[]) {
  const copies = readCopies();
  write({ ...copies, characters: { ...copies.characters, ...Object.fromEntries(ids.map((id) => [id, Date.now()])) } });
}

export const remindLater = () => write({ ...readCopies(), askAfter: Date.now() + LATER });
