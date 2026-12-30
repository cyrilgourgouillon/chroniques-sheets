import { COMPANION_FIELDS, introduced, readCompanions } from '@/shared/sheet/companions';
import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';
import type { SessionStats } from './sessionStats';
import { ALBUM_PREFIX, normalizeSession } from './sessionStore';

/** More than a year of a weekly game. Beyond that, the oldest sessions make room. */
export const LONGEST_ALBUM = 60;
/** A few dice rolled at home to try something are not a session. */
const ENOUGH_ROLLS = 5;
const ENOUGH_MS = 30 * 60 * 1000;

/** Who was there: enough to draw the card and the photograph again, and nothing else of the sheet. */
export interface Keepsake {
  who: SheetData;
  party: SheetData[];
}

/** A session that is over, as it was. */
export interface AlbumPage extends Keepsake {
  stats: SessionStats;
}

/** What earns the title of a session depends on it. */
const MAXIMUM = 'points_vie_max';

export const keepsakeOf = (data: SheetData): Keepsake => ({ who: { ...introduced(data), [MAXIMUM]: fieldText(data[MAXIMUM]) }, party: readCompanions(data) });

/** The fields that we know, whatever is stored. */
const readPerson = (stored: unknown): SheetData => {
  const source = (stored && typeof stored === 'object' ? stored : {}) as SheetData;
  return introduced(Object.fromEntries(COMPANION_FIELDS.map((field) => [field, source[field]])));
};

export function readKeepsake(stored: unknown): Keepsake | null {
  const { who, party } = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>;
  if (!who || typeof who !== 'object') return null;
  return { who: { ...readPerson(who), [MAXIMUM]: fieldText((who as SheetData)[MAXIMUM]) }, party: (Array.isArray(party) ? party : []).map(readPerson).filter(({ nom_personnage: name }) => name) };
}

export const isWorthKeeping = ({
  rolls, fights, startedAt, updatedAt,
}: SessionStats) => rolls >= ENOUGH_ROLLS || fights > 0 || updatedAt - startedAt >= ENOUGH_MS;

/** The latest first. A session is told by when it began: two tabs may both have put it away. */
export function withPage(album: readonly AlbumPage[], page: AlbumPage): AlbumPage[] {
  const others = album.filter(({ stats }) => stats.startedAt !== page.stats.startedAt);
  return [page, ...others].sort((one, other) => other.stats.startedAt - one.stats.startedAt).slice(0, LONGEST_ALBUM);
}

function normalizeAlbum(stored: unknown): AlbumPage[] {
  return (Array.isArray(stored) ? stored : []).flatMap((page: unknown): AlbumPage[] => {
    const stats = normalizeSession((page as Partial<AlbumPage> | null)?.stats);
    const keepsake = readKeepsake(page);
    return stats && keepsake ? [{ stats, ...keepsake }] : [];
  });
}

/** The past sessions of a character on this device. */
export function readAlbum(characterId: string): AlbumPage[] {
  try {
    return normalizeAlbum(JSON.parse(localStorage.getItem(ALBUM_PREFIX + characterId) ?? 'null'));
  } catch {
    return [];
  }
}

function writeAlbum(characterId: string, album: readonly AlbumPage[]) {
  try {
    if (album.length) localStorage.setItem(ALBUM_PREFIX + characterId, JSON.stringify(album));
    else localStorage.removeItem(ALBUM_PREFIX + characterId);
  } catch {
    // No room left: the sheets come first, and the session that begins is counted all the same.
  }
}

export function keepInAlbum(characterId: string, page: AlbumPage) {
  if (isWorthKeeping(page.stats)) writeAlbum(characterId, withPage(readAlbum(characterId), page));
}

export function removeFromAlbum(characterId: string, { stats }: AlbumPage): AlbumPage[] {
  const album = readAlbum(characterId).filter((page) => page.stats.startedAt !== stats.startedAt);
  writeAlbum(characterId, album);
  return album;
}
