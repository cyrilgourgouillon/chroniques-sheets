import {
  isSameRoll, MOST_FAVORITES, readFavorites, type Favorite,
} from './storage';

const APPLICATION = 'chroniques-dice';

/** The favourites in a file, for another browser or for the day when this one is emptied. */
export const writeBackup = (favorites: readonly Favorite[], now: Date) => JSON.stringify({
  application: APPLICATION, version: 1, savedAt: now.toISOString(), favorites,
}, null, 2);

/** The favourites of a backup. Null when it is not one. */
export function readBackup(text: string): Favorite[] | null {
  let file: unknown = null;
  try { file = JSON.parse(text); } catch { /* It is not even a file of ours. */ }
  const { application, favorites } = (file && typeof file === 'object' ? file : {}) as Record<string, unknown>;
  return application === APPLICATION && Array.isArray(favorites) ? readFavorites(favorites) : null;
}

/** Brings back those that are missing. One that is there already keeps the name it has now. */
export function restore(favorites: readonly Favorite[], kept: readonly Favorite[]): { favorites: Favorite[]; added: number } {
  const next = kept.reduce<Favorite[]>((all, favorite) => {
    if (all.length >= MOST_FAVORITES || all.some((other) => isSameRoll(other, favorite))) return all;
    // The time at which it was kept tells one from the next: two browsers may have had the same.
    const latest = Math.max(0, ...all.map(({ id }) => id));
    return [...all, all.some(({ id }) => id === favorite.id) ? { ...favorite, id: latest + 1 } : favorite];
  }, [...favorites]);
  return { favorites: next, added: next.length - favorites.length };
}
