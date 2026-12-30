import { emptySession, type SessionStats } from './sessionStats';

const PREFIX = 'chroniques-seance:';
/** Those that are over, one after the other: see `album.ts`. */
export const ALBUM_PREFIX = 'chroniques-album:';
/** Longer than a supper, shorter than a night: past it, the next roll opens another session. */
const SESSION_GAP_MS = 5 * 60 * 60 * 1000;

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** Whatever is stored, the counters are numbers. */
export function normalizeSession(stored: unknown): SessionStats | null {
  if (!stored || typeof stored !== 'object') return null;
  const source = stored as Record<string, unknown>;
  if (!isNumber(source.startedAt) || !isNumber(source.updatedAt)) return null;
  const blank = emptySession(source.startedAt);
  const counters = Object.fromEntries(Object.entries(blank).filter(([key, value]) => typeof value === 'number' && isNumber(source[key])).map(([key]) => [key, source[key]]));
  const hit = source.bestHit as Partial<Record<'total' | 'source', unknown>> | null | undefined;
  return { ...blank, ...counters, bestHit: hit && isNumber(hit.total) && typeof hit.source === 'string' ? { total: hit.total, source: hit.source } : null };
}

/** As it was written, with who was there. */
export function readStoredSession(characterId: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + characterId) ?? 'null');
  } catch {
    return null;
  }
}

/** The session of a character on this device. It is a memory of the table, not a part of the sheet. */
export const readSession = (characterId: string): SessionStats | null => normalizeSession(readStoredSession(characterId));

/** The session in progress, or a new one when the last is over. */
export function currentSession(stored: SessionStats | null, now: number): SessionStats {
  return stored && now - stored.updatedAt < SESSION_GAP_MS ? stored : emptySession(now);
}

/** `keepsake` tells who was there, for the day when the session is over. */
export function writeSession(characterId: string, stats: SessionStats | null, keepsake?: object) {
  try {
    if (stats) localStorage.setItem(PREFIX + characterId, JSON.stringify({ ...stats, ...keepsake }));
    else localStorage.removeItem(PREFIX + characterId);
  } catch {
    // The count goes on for as long as the page stays open.
  }
}

/** Those of characters that are gone leave with them. */
export function forgetSessions(kept: readonly string[]) {
  try {
    [PREFIX, ALBUM_PREFIX].forEach((prefix) => Object.keys(localStorage)
      .filter((key) => key.startsWith(prefix) && !kept.includes(key.slice(prefix.length)))
      .forEach((key) => localStorage.removeItem(key)));
  } catch {
    // Nothing to tidy up without a storage.
  }
}
