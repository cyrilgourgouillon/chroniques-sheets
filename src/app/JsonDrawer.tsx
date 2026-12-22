import {
  useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref,
} from 'react';
import { createPortal } from 'react-dom';
import { sameJson, serializeSheet } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import { JSON_AUTOSAVE_DELAY_MS, parseJsonDraft, scheduleJsonAutosave } from '@/features/file-actions/jsonAutosave';
import './JsonDrawer.css';

import { t } from '@/shared/i18n';

const tokenPattern = /("(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b|\b(?:true|false|null)\b|[{}:,]|\x5B|\x5D)/g;

function highlightJson(text: string) {
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  [...text.matchAll(tokenPattern)].forEach((match, index) => {
    const token = match[0];
    const start = match.index ?? 0;
    if (start > cursor) nodes.push(text.slice(cursor, start));
    let kind = '';
    if (token.startsWith('"')) {
      kind = /^\s*:/.test(text.slice(start + token.length)) ? 'json-key' : 'json-string';
    } else if (/^(true|false|null)$/.test(token)) kind = 'json-literal';
    else if (/^-?\d/.test(token)) kind = 'json-number';
    else if (/^(?:[{}:,]|\x5B|\x5D)$/.test(token)) kind = 'json-punctuation';
    nodes.push(kind ? <span className={kind} key={index}>{token}</span> : token);
    cursor = start + token.length;
  });
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

export default function JsonDrawer({
  data, onApply, onClose, closeRef,
}: {
  data: SheetData;
  onApply: (next: SheetData) => unknown;
  onClose: () => void;
  /** Closes the drawer from outside. Returns false when the player keeps an invalid draft. */
  closeRef: Ref<() => boolean>;
}) {
  const [draft, setDraft] = useState(() => serializeSheet(data));
  const [message, setMessage] = useState('');
  const [dirty, setDirty] = useState(false);
  const editBase = useRef(data);
  const current = useRef(data);
  current.current = data;
  const changedElsewhere = dirty && !sameJson(editBase.current, data);
  const parsed = useMemo(() => parseJsonDraft(draft), [draft]);
  const draftRef = useRef(draft);
  const dirtyRef = useRef(dirty);
  const parsedRef = useRef(parsed);
  draftRef.current = draft;
  dirtyRef.current = dirty;
  parsedRef.current = parsed;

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

  let feedback = message || t('jsonAutosaveHint');
  if (parsed.error) feedback = t('invalidJsonDetails', { error: parsed.error });
  if (changedElsewhere) feedback = t('jsonDraftConflict');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setMessage(t('jsonCopied'));
    } catch {
      setMessage(t('jsonCopyFailed'));
    }
  };

  return (
    <>
      {createPortal(
        <aside
          id="sheet-json-drawer"
          className="json-drawer"
          aria-labelledby="sheet-json-title"
        >
          <header className="json-drawer-header">
            <div>
              <p>{t('advancedEditing')}</p>
              <h2 id="sheet-json-title">{t('sheetJson')}</h2>
            </div>
            <button type="button" className="json-drawer-close" aria-label={t('closeJson')} onClick={requestClose}>×</button>
          </header>
          <div className="json-drawer-editor" aria-label={t('jsonEditor')}>
            <pre aria-hidden="true">{highlightJson(draft)}</pre>
            <textarea
              aria-label={t('editableRawJson')}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              value={draft}
              onChange={(event) => {
                if (!dirtyRef.current) editBase.current = data;
                dirtyRef.current = true;
                setDraft(event.target.value);
                setDirty(true);
                setMessage('');
              }}
              onScroll={(event) => {
                const pre = event.currentTarget.previousElementSibling;
                if (pre) { pre.scrollTop = event.currentTarget.scrollTop; pre.scrollLeft = event.currentTarget.scrollLeft; }
              }}
            />
          </div>
          <div className="json-drawer-footer">
            <p className={parsed.error || changedElsewhere ? 'json-drawer-error' : 'json-drawer-status'} role="status">
              {feedback}
            </p>
            <div className="json-drawer-actions">
              <button type="button" onClick={copy}>{t('copyAll')}</button>
            </div>
          </div>
        </aside>,
        document.body,
      )}
    </>
  );
}
