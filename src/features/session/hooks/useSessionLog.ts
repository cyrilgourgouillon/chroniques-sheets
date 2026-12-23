import {
  useCallback, useEffect, useRef, useState,
} from 'react';
import { useDice } from '@/features/dice';
import { useSheet } from '@/shared/sheet/SheetContext';
import {
  currentSession, followHistory, readSession, rollContribution, withContribution, writeSession, type CountedChange, type SessionStats,
} from '../model';

/**
 * Listens to the dice and to the changes of the sheet, and adds them up. What is undone is taken back:
 * the history tells which changes are still there.
 */
export function useSessionLog(characterId: string, revision: number) {
  const { log } = useDice();
  const { actionHistory } = useSheet();
  const [stats, setStats] = useState<SessionStats | null>(() => readSession(characterId));
  const lastRoll = useRef(0);
  const counted = useRef<{ revision: number; changes: CountedChange[] }>({ revision, changes: [] });
  const latest = useRef(stats);

  const record = useCallback((change: (session: SessionStats) => SessionStats) => {
    const now = Date.now();
    // Another tab may have played too.
    const next = { ...change(currentSession(readSession(characterId) ?? latest.current, now)), updatedAt: now };
    latest.current = next;
    writeSession(characterId, next);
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
    }, session));
  }, [log, record]);

  useEffect(() => {
    // Another version of the sheet took its place: its history starts over, but nothing was undone.
    const known = counted.current.revision === revision ? counted.current.changes : [];
    const { changes, takenBack, added } = followHistory(known, actionHistory);
    counted.current = { revision, changes };
    if (!takenBack.length && !added.length) return;
    record((session) => {
      const without = takenBack.reduce<SessionStats>((sum, contribution) => withContribution(sum, contribution, -1), session);
      return added.reduce<SessionStats>((sum, contribution) => withContribution(sum, contribution), without);
    });
  }, [actionHistory, revision, record]);

  const restart = useCallback(() => {
    latest.current = null;
    writeSession(characterId, null);
    setStats(null);
  }, [characterId]);

  return { stats, restart };
}
