import { emptyTally, normalizeTally, type Tally } from './tally';

const STORAGE_KEY = 'chroniques-statistiques';

/** Null as long as nothing was counted. */
export function readTally(): Tally | null {
  try {
    return normalizeTally(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'));
  } catch {
    return null;
  }
}

export function writeTally(tally: Tally | null) {
  try {
    if (tally) localStorage.setItem(STORAGE_KEY, JSON.stringify(tally));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing is lost but a count.
  }
}

/** Another tab may have counted too: what is stored comes first. */
export const changeTally = (change: (tally: Tally) => Tally, now: number) => writeTally(change(readTally() ?? emptyTally(now)));
