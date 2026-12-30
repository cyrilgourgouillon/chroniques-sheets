import { readPeople, type Somebody } from './people';

/** Who is kept, and what a file already holds of them. */
export interface Shelf {
  people: readonly Somebody[];
  /** When they were last saved in a file. */
  savedAt: number | null;
  /** Whether something changed since then. */
  isChanged: boolean;
}

export const EMPTY_SHELF: Shelf = { people: [], savedAt: null, isChanged: false };
/** As many as a long campaign needs, and as a browser keeps without trouble. */
export const MOST_KEPT = 400;
const APPLICATION = 'chroniques-portraits';

export function readShelf(stored: unknown): Shelf {
  const { people, savedAt, isChanged } = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>;
  const known = readPeople(people).slice(0, MOST_KEPT);
  return { people: known, savedAt: typeof savedAt === 'number' && Number.isFinite(savedAt) ? savedAt : null, isChanged: known.length > 0 && isChanged !== false };
}

const changed = (shelf: Shelf, people: readonly Somebody[]): Shelf => ({ ...shelf, people, isChanged: people.length > 0 });

export const isKept = ({ people }: Shelf, id: string) => people.some((one) => one.id === id);
export const keep = (shelf: Shelf, one: Somebody): Shelf => (isKept(shelf, one.id) || shelf.people.length >= MOST_KEPT ? shelf : changed(shelf, [...shelf.people, one]));
export const letGo = (shelf: Shelf, id: string): Shelf => changed(shelf, shelf.people.filter((one) => one.id !== id));
/** Whoever is kept is kept as they are now. */
export const update = (shelf: Shelf, next: Somebody): Shelf => (isKept(shelf, next.id) ? changed(shelf, shelf.people.map((one) => (one.id === next.id ? next : one))) : shelf);
export const renameFolder = (shelf: Shelf, from: string, to: string): Shelf => changed(shelf, shelf.people.map((one) => (one.folder === from ? { ...one, folder: to } : one)));

/** A file that brings them all back, in any browser. */
export const writeBackup = ({ people }: Shelf, now: Date) => JSON.stringify({
  application: APPLICATION, version: 1, savedAt: now.toISOString(), people,
}, null, 2);

/** The people of a backup. Null when it is not one. */
export function readBackup(file: unknown): Somebody[] | null {
  const { application, people } = (file && typeof file === 'object' ? file : {}) as Record<string, unknown>;
  return application === APPLICATION && Array.isArray(people) ? readPeople(people) : null;
}

/** Brings back who is missing. Whoever is there already stays as they are: they may have changed since. */
export function restore(shelf: Shelf, people: readonly Somebody[]) {
  const missing = people.filter(({ id }) => !isKept(shelf, id)).slice(0, MOST_KEPT - shelf.people.length);
  const next = missing.length ? { ...shelf, people: [...shelf.people, ...missing], isChanged: shelf.isChanged || shelf.people.length > 0 } : shelf;
  return { shelf: next, added: missing.length, known: people.filter(({ id }) => isKept(shelf, id)).length };
}
