import {
  useCallback, useEffect, useRef, useState,
} from 'react';
import { useDice } from '@/features/dice';
import { useSheet } from '@/shared/sheet/SheetContext';
import {
  changeTally, currentSession, followHistory, keepInAlbum, keepsakeOf, readKeepsake, readSession, readStoredSession, rollContribution, withContribution, withRoll, writeSession, type CountedChange, type SessionStats, type Tally,
} from '../model';

/**
 * Listens to the dice and to the changes of the sheet, and adds them up. What is undone is taken back:
 * the history tells which changes are still there.
 */
export function useSessionLog(characterId: string, revision: number) {
  const { log } = useDice();
  const { data, actionHistory } = useSheet();
  const [stats, setStats] = useState<SessionStats | null>(() => readSession(characterId));
  const lastRoll = useRef(0);
  const counted = useRef<{ revision: number; changes: CountedChange[] }>({ revision, changes: [] });
  const latest = useRef(stats);
  const sheet = useRef(data);
  sheet.current = data;

  /** The session, then everything since the first day, which outlives it. */
  const record = useCallback((change: (session: SessionStats) => SessionStats, changeAll: (tally: Tally, now: number) => Tally) => {
    const now = Date.now();
    // Another tab may have played too.
    const before = readSession(characterId) ?? latest.current;
    const session = currentSession(before, now);
    // It is over now that another one begins. One that was counted before 6.6.0 does not say who was there.
    if (before && session !== before) keepInAlbum(characterId, { stats: before, ...(readKeepsake(readStoredSession(characterId)) ?? keepsakeOf(sheet.current)) });
    const next = { ...change(session), updatedAt: now };
    changeTally((tally) => changeAll(session === before ? tally : { ...tally, sessions: tally.sessions + 1 }, now), now);
    latest.current = next;
    writeSession(characterId, next, keepsakeOf(sheet.current));
    setStats(next);
  }, [characterId]);

  useEffect(() => {
    const fresh = log.filter(({ id }) => id > lastRoll.current).reverse();
    if (!fresh.length) return;
    lastRoll.current = fresh[fresh.length - 1].id;
    record((session) => fresh.reduce((sum, roll) => {
      const { bestHit, ...contribution } = rollContribution(roll);
      const next = withContribution(sum, contribution);
      return bestHit && bestHit.total > (sum.bestHit?.total ?? 0) ? { ...next, bestHit } : next;
    }, session), (tally, now) => fresh.reduce((sum, roll) => withRoll(sum, roll, now), tally));
  }, [log, record]);

  useEffect(() => {
    // Another version of the sheet took its place: its history starts over, but nothing was undone.
    const known = counted.current.revision === revision ? counted.current.changes : [];
    const { changes, takenBack, added } = followHistory(known, actionHistory);
    counted.current = { revision, changes };
    if (!takenBack.length && !added.length) return;
    const recount = <Counted extends SessionStats | Tally>(counts: Counted) => {
      const without = takenBack.reduce<Counted>((sum, contribution) => withContribution(sum, contribution, -1), counts);
      return added.reduce<Counted>((sum, contribution) => withContribution(sum, contribution), without);
    };
    record(recount, recount);
  }, [actionHistory, revision, record]);

  const restart = useCallback(() => {
    latest.current = null;
    writeSession(characterId, null);
    setStats(null);
  }, [characterId]);

  return { stats, restart };
}
