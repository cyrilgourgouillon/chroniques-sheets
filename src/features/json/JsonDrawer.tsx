import {
  useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type KeyboardEvent, type Ref,
} from 'react';
import { createPortal } from 'react-dom';
import { recordDeeds } from '@/features/collection';
import { getSheetChanges, sameJson, serializeSheet } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import { JSON_AUTOSAVE_DELAY_MS, parseJsonDraft, scheduleJsonAutosave } from '@/features/file-actions/jsonAutosave';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { t, type TranslationKey } from '@/shared/i18n';
import Icon from '@/shared/ui/common/Icon';
import { Choice } from '@/shared/ui/fields/Fields';
import { normalized } from '@/shared/utils/normalized';
import JsonText from './JsonText';
import JsonTree from './JsonTree';
import { faultIn, type FaultReason } from './model/fault';
import { placesOf } from './model/places';
import {
  branchesOf, isBranch, matchesIn, withValue, type JsonPath, type JsonValue,
} from './model/tree';
import './JsonDrawer.css';

type View = 'tree' | 'text';

const REASONS: Record<FaultReason, TranslationKey> = {
  comma: 'jsonFaultComma', trailing: 'jsonFaultTrailing', string: 'jsonFaultString', colon: 'jsonFaultColon', key: 'jsonFaultKey', value: 'jsonFaultValue', end: 'jsonFaultEnd', extra: 'jsonFaultExtra',
};

/** Some blocks are put away, and an empty field is not written on the page. A closed list is there, not what it holds. */
const isOnPage = (selector: string) => [...document.querySelectorAll(selector)]
  .some((element) => (element.closest('details:not([open])') ?? element).getClientRects().length > 0);

/** The view chosen last, until the page is closed. */
let lastView: View = 'tree';

export default function JsonDrawer({
  data, onApply: applySheet, onLookAt, onClose, closeRef,
}: {
  data: SheetData;
  onApply: (next: SheetData) => unknown;
  /** Shows where the sheet has what is being changed, or nothing when it is not there. */
  onLookAt: (selector: string | null) => void;
  onClose: () => void;
  /** Closes the drawer from outside. Returns false when the player keeps an invalid draft. */
  closeRef: Ref<() => boolean>;
}) {
  const [draft, setDraft] = useState(() => serializeSheet(data));
  const [message, setMessage] = useState('');
  const [dirty, setDirty] = useState(false);
  const [view, setView] = useState<View>(lastView);
  const [query, setQuery] = useState('');
  /** Which of the lines found is in sight. */
  const [place, setPlace] = useState(0);
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const editBase = useRef(data);
  const current = useRef(data);
  current.current = data;
  const changedElsewhere = dirty && !sameJson(editBase.current, data);
  const parsed = useMemo(() => parseJsonDraft(draft), [draft]);
  const fault = useMemo(() => (parsed.error ? faultIn(draft) : null), [draft, parsed]);
  const draftRef = useRef(draft);
  const dirtyRef = useRef(dirty);
  const parsedRef = useRef(parsed);
  draftRef.current = draft;
  dirtyRef.current = dirty;
  parsedRef.current = parsed;
  const drawer = useRef<HTMLElement>(null);
  /** The fields changed since the drawer was opened: one word written in two goes is a single change. */
  const touched = useRef(new Set<string>());
  /** The width from which the sheet stays in sight, beside the drawer: the same as in `JsonDrawer.css`. */
  const isBeside = useMediaQuery('(width >= 1200px)');
  const field = useRef<HTMLTextAreaElement>(null);

  const root = useMemo(() => {
    if (fault) return null;
    try {
      const value = JSON.parse(draft) as JsonValue;
      return isBranch(value) ? value : null;
    } catch {
      return null;
    }
  }, [draft, fault]);
  const isSearching = Boolean(query.trim());
  const matches = useMemo(() => (root && view === 'tree' && isSearching ? matchesIn(root, query) : null), [root, view, isSearching, query]);
  const found = useMemo(() => {
    const needle = normalized(query).trim();
    if (!needle || view !== 'text') return [];
    return draft.split('\n').flatMap((line, index) => (normalized(line).includes(needle) ? [index + 1] : []));
  }, [draft, query, view]);
  const currentLine = found.length ? found[place % found.length] : null;

  const onApply = useCallback((next: SheetData) => {
    const fresh = getSheetChanges(current.current, next).filter(({ field: name }) => !touched.current.has(name));
    fresh.forEach(({ field: name }) => touched.current.add(name));
    applySheet(next);
    if (fresh.length) recordDeeds({ jsonFixes: 1 });
  }, [applySheet]);

  useEffect(() => {
    if (!dirtyRef.current) setDraft(serializeSheet(data));
  }, [data]);

  useEffect(() => {
    if (!dirty || changedElsewhere) return undefined;
    return scheduleJsonAutosave(draft, (nextData) => {
      if (!sameJson(editBase.current, current.current)) return;
      onApply(nextData);
      dirtyRef.current = false;
      setDirty(false);
      setMessage(t('jsonChangesSaved'));
    }, JSON_AUTOSAVE_DELAY_MS);
  }, [dirty, draft, changedElsewhere, onApply]);

  useEffect(() => {
    // The file window gives the focus back to its button first, which the drawer hides on a phone.
    const frame = requestAnimationFrame(() => drawer.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, []);

  const showLine = useCallback((line: number) => {
    drawer.current?.querySelector(`[data-line="${line}"]`)?.scrollIntoView({ block: 'center' });
  }, []);
  useEffect(() => { if (currentLine) showLine(currentLine); }, [currentLine, showLine]);

  const requestClose = useCallback(() => {
    if (!dirtyRef.current) {
      onClose();
      return true;
    }
    const result = parsedRef.current;
    if (result.value && !changedElsewhere) {
      onApply(result.value);
      dirtyRef.current = false;
      setDirty(false);
      onClose();
      return true;
    }
    // eslint-disable-next-line no-alert -- an invalid draft would otherwise be lost silently
    if (!window.confirm(t(changedElsewhere ? 'discardDraftPrompt' : 'discardInvalidJson'))) return false;
    onClose();
    return true;
  }, [onApply, onClose, changedElsewhere]);

  useImperativeHandle(closeRef, () => requestClose, [requestClose]);

  const type = (text: string) => {
    if (!dirtyRef.current) editBase.current = data;
    dirtyRef.current = true;
    setDraft(text);
    setDirty(true);
    setMessage('');
  };

  /** A value changed in the tree is complete: it does not wait, unless a draft is already waiting. */
  const changeValue = (path: JsonPath, value: JsonValue) => {
    if (!root) return;
    const text = JSON.stringify(withValue(root, path, value), null, 2);
    const next = parseJsonDraft(text).value;
    if (dirty || !next) {
      type(text);
      return;
    }
    setDraft(text);
    onApply(next);
    setMessage(t('jsonChangesSaved'));
    // The value may no longer be what is looked for: its line is gone, and the focus with it.
    requestAnimationFrame(() => { if (document.activeElement === document.body) drawer.current?.focus({ preventScroll: true }); });
  };

  const lookAt = (path: JsonPath) => {
    if (isBeside) onLookAt(placesOf(path).find(isOnPage) ?? null);
  };

  const toggle = (key: string) => setOpened((before) => {
    const next = new Set(before);
    if (!next.delete(key)) next.add(key);
    return next;
  });

  const pickView = (next: View) => {
    lastView = next;
    setView(next);
  };

  const search = (text: string) => {
    setQuery(text);
    setPlace(0);
  };

  const step = (by: 1 | -1) => setPlace((before) => (before + by + found.length) % Math.max(1, found.length));

  const onSearchKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && view === 'text') {
      event.preventDefault();
      step(event.shiftKey ? -1 : 1);
    } else if (event.key === 'Escape' && query) {
      event.preventDefault();
      event.stopPropagation();
      search('');
    }
  };

  const goToFault = () => {
    if (!fault) return;
    pickView('text');
    // The text may have to appear first.
    requestAnimationFrame(() => {
      field.current?.focus({ preventScroll: true });
      field.current?.setSelectionRange(fault.position, fault.position);
      showLine(fault.line);
    });
  };

  const isBroken = Boolean(parsed.error) || changedElsewhere;
  let feedback = message || t(view === 'tree' ? 'jsonTreeHint' : 'jsonAutosaveHint');
  if (parsed.error) feedback = t('invalidJsonDetails', { error: fault ? t('jsonFaultAt', { line: fault.line, reason: t(REASONS[fault.reason]) }) : parsed.error });
  if (changedElsewhere) feedback = t('jsonDraftConflict');

  const count = matches ? matches.count : found.length;
  const matchCount = () => {
    if (!count) return t('jsonNoMatch');
    if (view === 'text') return `${(place % count) + 1} / ${count}`;
    return count === 1 ? t('jsonOneMatch') : t('jsonMatches', { count });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setMessage(t('jsonCopied'));
    } catch {
      setMessage(t('jsonCopyFailed'));
    }
  };

  return createPortal(
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Escape closes it from any of its fields
    <aside
      ref={drawer}
      id="sheet-json-drawer"
      className="json-drawer"
      aria-labelledby="sheet-json-title"
      tabIndex={-1}
      onKeyDown={(event) => { if (event.key === 'Escape' && !event.nativeEvent.isComposing) requestClose(); }}
    >
      <header className="json-drawer-header">
        <h2 id="sheet-json-title">{t('sheetJson')}</h2>
        <Choice
          label={t('jsonView')}
          value={view}
          options={[{ value: 'tree', label: t('jsonTree') }, { value: 'text', label: t('jsonText') }]}
          onPick={(value) => pickView(value as View)}
        />
        <button type="button" className="json-drawer-close" aria-label={t('closeJson')} onClick={requestClose}>×</button>
      </header>
      <div className="json-drawer-tools">
        <div className="json-search" role="search">
          <Icon name="search" />
          <input
            type="search"
            aria-label={t('jsonSearch')}
            placeholder={t('jsonSearch')}
            autoCapitalize="off"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => search(event.target.value)}
            onKeyDown={onSearchKey}
          />
          {isSearching && <span aria-live="polite">{matchCount()}</span>}
          {view === 'text' && found.length > 1 && (
            <>
              <button type="button" aria-label={t('jsonPrevious')} onClick={() => step(-1)}>↑</button>
              <button type="button" aria-label={t('jsonNext')} onClick={() => step(1)}>↓</button>
            </>
          )}
        </div>
        {view === 'tree' && root && !isSearching && (
          <button type="button" className="json-fold" onClick={() => setOpened(opened.size ? new Set() : new Set(branchesOf(root)))}>
            {t(opened.size ? 'jsonCloseAll' : 'jsonOpenAll')}
          </button>
        )}
      </div>
      <div className="json-drawer-editor" role="group" aria-label={t('jsonEditor')}>
        {view === 'text' && <JsonText text={draft} onChange={type} found={found} current={currentLine} faultLine={fault?.line ?? null} fieldRef={field} />}
        {view === 'tree' && root && <JsonTree root={root} opened={opened} onToggle={toggle} onChange={changeValue} onPick={lookAt} query={query} matches={matches} />}
        {view === 'tree' && !root && <p className="json-broken">{t('jsonTreeBroken')}</p>}
      </div>
      <footer className="json-drawer-footer">
        <p className={isBroken ? 'json-drawer-error' : 'json-drawer-status'} role="status">{feedback}</p>
        {fault && !changedElsewhere && <button type="button" onClick={goToFault}>{t('jsonGoToFault')}</button>}
        <button type="button" onClick={copy}>{t('copyAll')}</button>
      </footer>
    </aside>,
    document.body,
  );
}
