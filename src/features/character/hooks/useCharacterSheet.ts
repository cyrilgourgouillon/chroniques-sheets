import { askedColorOf } from '@/features/dice/model';
import { fieldText } from '@/shared/sheet/fieldText';
import { t } from '@/shared/i18n';
import {
  useCallback, useEffect, useRef, useState,
} from 'react';
import { DEFAULT_THEME } from '@/shared/sheet/defaults';
import {
  clearCharacterDraft,
  CollectionConflict,
  getSheetActionMergeKey,
  getSheetChanges,
  recordSheetAction,
  rollbackSheetHistory,
  sameJson,
  stageCharacterDraft,
  type CharacterDraft,
  type CharacterEntry,
  type SheetHistoryEntry,
} from '@/shared/sheet/model';
import type { NotifyStatus } from '@/shared/types/status';

import type { SheetData } from '@/shared/sheet/types';

/** Typing bursts are written once: serialising the whole sheet per keystroke is wasted work. */
const SAVE_DELAY_MS = 250;
const SAVE_RETRY_MS = 5000;
const HISTORY_DEBOUNCE_MS = 1000;
export type { SheetData } from '@/shared/sheet/types';

interface UseCharacterSheetOptions {
  entry: CharacterEntry | null;
  generation?: string;
  save: (base: CharacterEntry, next: SheetData, generation?: string) => Promise<CharacterEntry>;
  notify?: NotifyStatus;
  editing: () => boolean;
  onMissing: () => void;
}

/** The editor is mounted for one character. Mutations and history share its local draft. */
export function useCharacterSheet({
  entry, generation, save, notify, editing, onMissing,
}: UseCharacterSheetOptions) {
  const [data, setData] = useState<SheetData>(() => entry?.data ?? {});
  const theme = fieldText(data.theme) || DEFAULT_THEME;
  const latest = useRef(data);
  const base = useRef(entry);
  const baseGeneration = useRef(generation);
  const historyRef = useRef<SheetHistoryEntry<SheetData>[]>([]);
  const [history, setHistory] = useState(historyRef.current);
  const nextActionId = useRef(0);
  const typingTimers = useRef(new Map<string, number>());
  type SaveState = 'saved' | 'failed' | 'conflict';
  const [saveResult, setSaveResult] = useState<{ state: SaveState }>({ state: 'saved' });
  const { state: saveState } = saveResult;
  const observed = useRef({ entry, generation });
  const journalToken = useRef<string | null>(null);
  const staged = useRef<CharacterDraft | null>(null);
  const [revision, setRevision] = useState(0);
  const pending = useRef<Promise<boolean> | null>(null);

  const clearTyping = useCallback(() => {
    typingTimers.current.forEach((timer) => window.clearTimeout(timer));
    typingTimers.current.clear();
  }, []);

  const flush = useCallback(async (): Promise<boolean> => {
    while (pending.current) {
      // eslint-disable-next-line no-await-in-loop -- each write must acknowledge its exact base
      if (!(await pending.current)) return false;
    }
    const acknowledged = base.current;
    const draft = latest.current;
    if (!acknowledged || sameJson(draft, acknowledged.data)) return true;
    const attempt = save(acknowledged, draft, baseGeneration.current).then((saved) => {
      if (staged.current && sameJson(staged.current.payload?.data, saved.data)) {
        clearCharacterDraft(staged.current);
        staged.current = null;
      }
      base.current = saved;
      setSaveResult({ state: 'saved' });
      return true;
    }).catch((error: unknown) => {
      setSaveResult({ state: error instanceof CollectionConflict ? 'conflict' : 'failed' });
      return false;
    }).finally(() => { pending.current = null; });
    pending.current = attempt;
    return attempt;
  }, [save]);

  const adopt = useCallback((next: CharacterEntry | null, nextGeneration: string | undefined) => {
    base.current = next;
    baseGeneration.current = nextGeneration;
    latest.current = next?.data ?? {};
    clearTyping();
    historyRef.current = [];
    setHistory([]);
    setData(latest.current);
    setSaveResult({ state: 'saved' });
    setRevision((current) => current + 1);
    if (!next) onMissing();
  }, [clearTyping, onMissing]);

  useEffect(() => {
    if (pending.current || (generation === observed.current.generation && sameJson(entry, observed.current.entry))) return;
    observed.current = { entry, generation };
    if (generation === baseGeneration.current && sameJson(entry, base.current)) return;
    if (base.current && !sameJson(latest.current, base.current.data)) {
      setSaveResult({ state: 'conflict' });
      return;
    }
    adopt(entry, generation);
    if (entry) notify?.(t('sheetUpdatedFromOtherTab'), 'info');
  }, [entry, generation, adopt, notify, saveResult]);

  const commit = useCallback((
    next: SheetData,
    mergeKey: string | null,
    { label, textAreaField }: { label?: string; textAreaField?: string } = {},
  ) => {
    if (!base.current || !editing()) return false;
    const previous = latest.current;
    const changed = Object.keys(previous).length !== Object.keys(next).length
      || Object.keys(previous).some((key) => !Object.is(previous[key], next[key]));
    if (!changed) return false;

    const timestamp = Date.now();
    const action: SheetHistoryEntry<SheetData> = {
      id: `${timestamp}-${nextActionId.current += 1}`,
      label,
      timestamp,
      mergeKey,
      before: previous,
      changes: getSheetChanges(previous, next, new Set(textAreaField ? [textAreaField] : [])),
    };
    const merge = Boolean(mergeKey && typingTimers.current.has(mergeKey));
    latest.current = next;
    historyRef.current = recordSheetAction(historyRef.current, action, merge);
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
  }, [editing]);

  const update = useCallback(
    (name: string, value: unknown, options?: { textArea?: boolean }) => {
      commit(
        { ...latest.current, [name]: value },
        name,
        { textAreaField: options?.textArea ? name : undefined },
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
      commit(next, getSheetActionMergeKey(changes, actionKey));
    },
    [commit],
  );

  const replace = useCallback((next: SheetData) => {
    if (!base.current || !editing()) return false;
    commit(next, null, { label: t('sheetReplaced') });
    return true;
  }, [commit, editing]);

  const rollback = useCallback((id: string) => {
    if (!editing()) return;
    clearTyping();
    const result = rollbackSheetHistory(historyRef.current, id);
    if (!result.data) return;
    latest.current = result.data;
    historyRef.current = result.history;
    setHistory(result.history);
    setData(result.data);
  }, [clearTyping, editing]);

  useEffect(() => clearTyping, [clearTyping]);

  useEffect(() => {
    if (!base.current || saveResult.state === 'conflict' || sameJson(latest.current, base.current.data)) return undefined;
    const timer = window.setTimeout(flush, saveResult.state === 'failed' ? SAVE_RETRY_MS : SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [data, flush, saveResult]);

  useEffect(() => {
    const flushOnExit = () => {
      if (base.current && !sameJson(latest.current, base.current.data)) {
        journalToken.current ??= crypto.randomUUID();
        staged.current = stageCharacterDraft(journalToken.current, base.current, latest.current, baseGeneration.current);
      }
      flush();
    };
    const flushWhenHidden = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flushOnExit);
    document.addEventListener('visibilitychange', flushWhenHidden);
    return () => {
      window.removeEventListener('pagehide', flushOnExit);
      document.removeEventListener('visibilitychange', flushWhenHidden);
    };
  }, [flush]);

  useEffect(() => {
    document.body.dataset.theme = theme;
    const themeColor = getComputedStyle(document.body).getPropertyValue('--toolbar-start').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor);
  }, [theme]);

  const diceColor = askedColorOf(data);
  useEffect(() => {
    document.body.dataset.d20 = diceColor ?? 'theme';
    // Until a colour is asked for, the sets that have a single one keep it.
    if (diceColor) document.body.dataset.diceColor = diceColor;
    else delete document.body.dataset.diceColor;
  }, [diceColor]);

  return {
    data,
    getDraft: () => latest.current,
    getBase: () => base.current,
    update,
    apply,
    theme,
    replace,
    actionHistory: history,
    rollback,
    saveState,
    revision,
    flush,
    discardDraft: () => {
      if (staged.current) clearCharacterDraft(staged.current);
      adopt(entry, generation);
    },
  };
}
