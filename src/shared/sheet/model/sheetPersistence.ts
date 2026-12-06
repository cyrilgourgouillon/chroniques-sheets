import { readStoredSheet, writeStoredSheet } from './sheetStorage';

export type SaveStatus = 'idle' | 'saved' | 'failed';

export interface SheetSaveCoordinator {
  /** Last sheet storage confirmed. Never advances on a failed write. */
  readonly stored: Record<string, unknown>;
  /** Attempt to persist all pending changes. */
  flush(): SaveStatus;
  /** Track the latest edited sheet and mark it dirty. */
  update(next: Record<string, unknown>): void;
  /** Adopt a sheet already present in storage (other tab). */
  adopt(next: Record<string, unknown>): void;
  /** Whether a failed write is awaiting retry. */
  readonly failed: boolean;
}

export interface SaveCoordinatorOptions {
  initial?: Record<string, unknown>;
  read?: () => Record<string, unknown>;
  write?: (data: Record<string, unknown>) => boolean;
}

/**
 * Owns the save state machine used by the sheet hook. Keeping it pure makes the
 * critical rule explicit: only a successful write advances `stored`.
 */
export function createSheetSaveCoordinator({
  initial,
  read = readStoredSheet,
  write = writeStoredSheet,
}: SaveCoordinatorOptions = {}): SheetSaveCoordinator {
  let current = initial ?? read();
  let stored = current;
  let dirty = false;
  let failed = false;

  const flush = (): SaveStatus => {
    if (!dirty && !failed) return 'idle';
    if (write(current)) {
      stored = current;
      dirty = false;
      failed = false;
      return 'saved';
    }
    // Keep the last acknowledged sheet and the dirty flag: the exact same data
    // must be retried, even if the user makes no further edit.
    failed = true;
    dirty = true;
    return 'failed';
  };

  return {
    get stored() { return stored; },
    get failed() { return failed; },
    flush,
    update(next) {
      current = next;
      dirty = true;
    },
    adopt(next) {
      current = next;
      stored = next;
      dirty = false;
      failed = false;
    },
  };
}
