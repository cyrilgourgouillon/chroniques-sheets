import {
  useCallback, useEffect, useRef, useState,
} from 'react';
import { DEFAULT_THEME } from '@/shared/sheet/defaults';
import {
  createSheetSaveCoordinator,
  getSheetActionMergeKey,
  getSheetChanges,
  parseSheet,
  readStorage,
  recordSheetAction,
  rollbackSheetHistory,
  STORAGE_KEY,
  type SheetHistoryEntry,
  type SheetSaveCoordinator,
  type StorageRead,
} from '@/shared/sheet/model';
import type { NotifyStatus } from '@/shared/types/status';

import type { SheetData } from '@/shared/sheet/types';

const FAILED_MESSAGE = '⚠ Sauvegarde impossible';
const RESTORED_MESSAGE = '✓ Sauvegarde rétablie';
const OTHER_TAB_MESSAGE = '↻ Fiche mise à jour depuis un autre onglet';
/** Typing bursts are written once: serialising the whole sheet per keystroke is wasted work. */
const SAVE_DELAY_MS = 250;
const SAVE_RETRY_MS = 5000;
const HISTORY_DEBOUNCE_MS = 1000;
export type { SheetData } from '@/shared/sheet/types';

export interface CorruptRecovery {
  /** Raw unreadable payload, available for download or inspection. */
  raw: string;
  /** Whether the raw payload was also copied to `perso_sheet_corrompu`. */
  preserved: boolean;
}

interface UseCharacterSheetOptions {
  notify?: NotifyStatus;
}

/**
 * Owns the sheet field map: restores it from local storage, persists every change,
 * follows edits made in another tab, and keeps the document theme in sync.
 * Failed writes stay dirty and are retried; an unreadable stored payload is
 * preserved and reported through `corruptRecovery` instead of being overwritten.
 */
export function useCharacterSheet({ notify }: UseCharacterSheetOptions = {}) {
  const [initialRead] = useState<StorageRead>(() => readStorage());
  const [data, setData] = useState<SheetData>(() => initialRead.sheet as SheetData);
  const [corruptRecovery, setCorruptRecovery] = useState<CorruptRecovery | null>(() => (
    initialRead.kind === 'corrupt'
      ? { raw: initialRead.raw, preserved: initialRead.preserved }
      : null
  ));
  const theme = data.theme || DEFAULT_THEME;
  /** Set by `replace`: an import announces its own outcome. */
  const silent = useRef(false);
  const latest = useRef(data);
  const historyRef = useRef<SheetHistoryEntry<SheetData>[]>([]);
  const [history, setHistory] = useState(historyRef.current);
  const nextActionId = useRef(0);
  const typingTimers = useRef(new Map<string, number>());
  const [saveFailed, setSaveFailed] = useState(false);
  const retryTimer = useRef<number | undefined>(undefined);
  const flushRef = useRef<() => void>(() => {});
  const retrySave = useCallback(() => flushRef.current(), []);

  const [saves] = useState<SheetSaveCoordinator>(() => createSheetSaveCoordinator({
    initial: initialRead.sheet,
  }));

  const corruptRecoveryRef = useRef(corruptRecovery);
  corruptRecoveryRef.current = corruptRecovery;

  const clearRetry = useCallback(() => {
    window.clearTimeout(retryTimer.current);
    retryTimer.current = undefined;
  }, []);

  const flush = useCallback(() => {
    if (corruptRecoveryRef.current) return;
    const wasFailed = saves.failed;
    const status = saves.flush();
    if (status === 'failed') {
      setSaveFailed(true);
      if (!silent.current) notify?.(FAILED_MESSAGE, 'error');
      clearRetry();
      retryTimer.current = window.setTimeout(retrySave, SAVE_RETRY_MS);
    } else if (status === 'saved') {
      setSaveFailed(false);
      if (wasFailed && !silent.current) notify?.(RESTORED_MESSAGE, 'success');
      clearRetry();
    }
    silent.current = false;
  }, [clearRetry, notify, retrySave, saves]);
  flushRef.current = flush;

  const commit = useCallback((
    next: SheetData,
    label: string,
    mergeKey: string | null,
    textAreaField?: string,
  ) => {
    const previous = latest.current;
    const changed = Object.keys(previous).length !== Object.keys(next).length
      || Object.keys(previous).some((key) => !Object.is(previous[key], next[key]));
    if (!changed) return false;

    const timestamp = Date.now();
    const entry: SheetHistoryEntry<SheetData> = {
      id: `${timestamp}-${nextActionId.current += 1}`,
      label,
      timestamp,
      mergeKey,
      before: previous,
      changes: getSheetChanges(previous, next, new Set(textAreaField ? [textAreaField] : [])),
    };
    const merge = Boolean(mergeKey && typingTimers.current.has(mergeKey));
    latest.current = next;
    saves.update(next);
    historyRef.current = recordSheetAction(historyRef.current, entry, merge);
    setHistory(historyRef.current);
    setData(next);
    if (mergeKey) {
      const currentTimer = typingTimers.current.get(mergeKey);
      if (currentTimer) window.clearTimeout(currentTimer);
      typingTimers.current.set(mergeKey, window.setTimeout(() => {
        typingTimers.current.delete(mergeKey);
      }, HISTORY_DEBOUNCE_MS));
    }
    return true;
  }, [saves]);

  const update = useCallback(
    (name: string, value: unknown, options?: { textArea?: boolean }) => {
      commit(
        { ...latest.current, [name]: value },
        `Modification : ${name.replaceAll('_', ' ')}`,
        name,
        options?.textArea ? name : undefined,
      );
    },
    [commit],
  );
  /** Rewrites the sheet through a pure transform — row shuffling, rests, … */
  const apply = useCallback(
    (transform: (current: SheetData) => SheetData, actionKey?: string) => {
      const previous = latest.current;
      const next = transform(previous);
      const changes = getSheetChanges(previous, next);
      const mergeKey = getSheetActionMergeKey(changes, actionKey);
      commit(
        next,
        changes.length > 1 ? `Action sur ${changes.length} champs` : 'Modification de la fiche',
        mergeKey,
      );
    },
    [commit],
  );

  /** Swaps the whole sheet (import): the caller announces its own outcome instead. */
  const replace = useCallback((next: SheetData) => {
    silent.current = true;
    if (commit(next, 'Remplacement de la fiche', null)) saves.update(next);
    else silent.current = false;
  }, [commit, saves]);

  const rollback = useCallback((id: string) => {
    typingTimers.current.forEach((timer) => window.clearTimeout(timer));
    typingTimers.current.clear();
    const result = rollbackSheetHistory(historyRef.current, id);
    if (!result.data) return;
    silent.current = false;
    latest.current = result.data;
    saves.update(result.data);
    historyRef.current = result.history;
    setHistory(result.history);
    setData(result.data);
  }, [saves]);

  useEffect(() => () => {
    typingTimers.current.forEach((timer) => window.clearTimeout(timer));
    typingTimers.current.clear();
  }, []);

  useEffect(() => {
    if (corruptRecovery) return undefined;
    const timer = window.setTimeout(flush, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [data, corruptRecovery, flush]);

  useEffect(() => () => clearRetry(), [clearRetry]);

  // a closing or hidden tab must not lose the last keystrokes still waiting for the timer
  useEffect(() => {
    const flushWhenHidden = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flushWhenHidden);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flushWhenHidden);
      flush();
    };
  }, [flush]);

  // another tab saved: take its sheet rather than overwrite it with ours on the next keystroke
  useEffect(() => {
    const followOtherTab = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || event.key !== STORAGE_KEY || event.newValue === null) return;
      let next: SheetData;
      try {
        next = parseSheet(event.newValue);
      } catch {
        return;
      }
      typingTimers.current.forEach((timer) => window.clearTimeout(timer));
      typingTimers.current.clear();
      clearRetry();
      setSaveFailed(false);
      setCorruptRecovery(null);
      saves.adopt(next);
      latest.current = next;
      historyRef.current = [];
      setHistory([]);
      setData(next);
      notify?.(OTHER_TAB_MESSAGE, 'info');
    };
    window.addEventListener('storage', followOtherTab);
    return () => window.removeEventListener('storage', followOtherTab);
  }, [clearRetry, notify, saves]);

  useEffect(() => {
    document.body.dataset.theme = theme;
    const themeColor = getComputedStyle(document.body).getPropertyValue('--toolbar-start').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor);
  }, [theme]);

  /** Leaves the corrupt payload in quarantine and starts writing a fresh sheet. */
  const discardCorruptRecovery = useCallback(() => {
    setCorruptRecovery(null);
    saves.update(latest.current);
    clearRetry();
  }, [clearRetry, saves]);

  return {
    data,
    update,
    apply,
    theme,
    replace,
    actionHistory: history,
    rollback,
    saveFailed,
    retrySave,
    corruptRecovery,
    discardCorruptRecovery,
  };
}
