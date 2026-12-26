/** A few fights: followed turn by turn, each round takes about five of them. */
export const MAX_HISTORY_ENTRIES = 100;

export interface SheetChange {
  field: string;
  before: unknown;
  after: unknown;
  beforePresent: boolean;
  afterPresent: boolean;
  textArea?: boolean;
}

export interface SheetHistoryEntry<T> {
  id: string;
  /** Only for what its changes would not tell, such as a whole new sheet. */
  label?: string;
  timestamp: number;
  mergeKey: string | null;
  before: T;
  changes: SheetChange[];
}

export function getSheetChanges<T extends Record<string, unknown>>(
  before: T,
  after: T,
  textAreaFields: ReadonlySet<string> = new Set(),
): SheetChange[] {
  const fields = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...fields]
    .filter((field) => (
      (field in before) !== (field in after)
      || JSON.stringify(before[field]) !== JSON.stringify(after[field])
    ))
    .map((field) => ({
      field,
      before: before[field],
      after: after[field],
      beforePresent: field in before,
      afterPresent: field in after,
      ...(textAreaFields.has(field) ? { textArea: true } : {}),
    }));
}

export function getSheetActionMergeKey(
  changes: SheetChange[],
  actionKey?: string,
): string | null {
  if (actionKey) return `action:${actionKey}`;
  if (!changes.length) return null;
  return `fields:${changes.map(({ field }) => field).sort().join(',')}`;
}

const isFlag = (value: unknown) => value === 'true' || value === 'false';
/** A box that nobody had ever touched, ticked then unticked, or the other way round: it is as it was, whatever it is worth untouched. */
const isBackAgain = (first: SheetChange, second: SheetChange) => (
  !first.beforePresent && isFlag(first.after) && isFlag(second.after) && first.after !== second.after
);

/**
 * Adds an action, or makes it one with the latest when `merge` says so. What is typed then erased, or ticked then
 * unticked, was only a mistake: with `isTyped`, nothing is left of it. Two actions that cancel each other out have both
 * happened, and stay apart.
 */
export function recordSheetAction<T>(
  history: SheetHistoryEntry<T>[],
  action: SheetHistoryEntry<T>,
  merge: boolean,
  isTyped = false,
): SheetHistoryEntry<T>[] {
  const [latest, ...older] = history;
  if (
    merge
    && latest
    && action.mergeKey
    && latest.mergeKey === action.mergeKey
  ) {
    const changes = new Map(latest.changes.map((change) => [change.field, change]));
    action.changes.forEach((change) => {
      const original = changes.get(change.field);
      if (original && isBackAgain(original, change)) changes.delete(change.field);
      else {
        changes.set(change.field, original
          ? {
            ...original,
            after: change.after,
            afterPresent: change.afterPresent,
          }
          : change);
      }
    });
    const left = [...changes.values()].filter(({
      before, after, beforePresent, afterPresent,
    }) => beforePresent !== afterPresent || JSON.stringify(before) !== JSON.stringify(after));
    if (left.length) return [{ ...latest, timestamp: action.timestamp, changes: left }, ...older];
    if (isTyped) return older;
  }
  return [action, ...history].slice(0, MAX_HISTORY_ENTRIES);
}

/** The sheet once a change is made. */
export function sheetAfterChange<T extends Record<string, unknown>>({ before, changes }: SheetHistoryEntry<T>): T {
  const after: Record<string, unknown> = { ...before };
  changes.forEach(({ field, after: value, afterPresent }) => {
    if (afterPresent) after[field] = value;
    else delete after[field];
  });
  return after as T;
}

/** What was done, and what was undone since. The latest come first in both: put together, they are a single line of time. */
export interface SheetTimeline<T> {
  done: SheetHistoryEntry<T>[];
  undone: SheetHistoryEntry<T>[];
}

interface TimelineMove<T> extends SheetTimeline<T> {
  data: T;
}

/** Undoes an action, and those that came after it. Null when it is not there. */
export function rollbackSheetHistory<T extends Record<string, unknown>>({ done, undone }: SheetTimeline<T>, id: string): TimelineMove<T> | null {
  const index = done.findIndex((entry) => entry.id === id);
  if (index < 0) return null;
  return { data: done[index].before, done: done.slice(index + 1), undone: [...undone, ...done.slice(0, index + 1)] };
}

/** Does an action again, and those that came before it. */
export function redoSheetHistory<T extends Record<string, unknown>>({ done, undone }: SheetTimeline<T>, id: string): TimelineMove<T> | null {
  const index = undone.findIndex((entry) => entry.id === id);
  if (index < 0) return null;
  return { data: sheetAfterChange(undone[index]), done: [...undone.slice(index), ...done], undone: undone.slice(0, index) };
}
