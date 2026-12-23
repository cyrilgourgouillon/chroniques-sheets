import type { SheetHistoryEntry } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import { changeContribution, isEmptyContribution, type Contribution } from './sessionStats';

type Entry = SheetHistoryEntry<SheetData>;

/** A change of the history, with what it brought to the session. The latest come first, as in the history. */
export interface CountedChange {
  entry: Entry;
  contribution: Contribution;
}

/**
 * What the history adds since the last look, and what it takes back. A change that was undone is newer than
 * those still there. One that is older has only left a history that never keeps them all.
 */
export function followHistory(known: readonly CountedChange[], history: readonly Entry[]) {
  const knownById = new Map(known.map((change) => [change.entry.id, change]));
  const kept = new Set(history.map(({ id }) => id));
  const lastKept = known.map(({ entry }) => kept.has(entry.id)).lastIndexOf(true);
  const undone = known.filter(({ entry }, index) => !kept.has(entry.id) && (lastKept < 0 || index < lastKept));
  const changes = history.map((entry): CountedChange => {
    const before = knownById.get(entry.id);
    return before?.entry === entry ? before : { entry, contribution: changeContribution(entry) };
  });
  // A change still being typed replaces what it was a moment ago.
  const replaced = changes.filter((change) => knownById.get(change.entry.id) !== change);
  return {
    changes,
    takenBack: [...undone, ...replaced.flatMap(({ entry }) => knownById.get(entry.id) ?? [])].map(({ contribution }) => contribution).filter((contribution) => !isEmptyContribution(contribution)),
    added: replaced.map(({ contribution }) => contribution).filter((contribution) => !isEmptyContribution(contribution)),
  };
}
