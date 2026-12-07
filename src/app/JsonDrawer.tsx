import {
  useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import { createPortal } from 'react-dom';
import { serializeSheet } from '@/shared/sheet/model';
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

export default function JsonDrawer({ data, onApply, onClose }) {
  const [draft, setDraft] = useState(() => serializeSheet(data));
  const [message, setMessage] = useState('');
  const [dirty, setDirty] = useState(false);
  const parsed = useMemo(() => parseJsonDraft(draft), [draft]);
  const draftRef = useRef(draft);
  const dirtyRef = useRef(dirty);
  const parsedRef = useRef(parsed);
  draftRef.current = draft;
  dirtyRef.current = dirty;
  parsedRef.current = parsed;

  useEffect(() => {
    if (!dirty) return undefined;
    return scheduleJsonAutosave(draft, (nextData) => {
      onApply(nextData);
      setDirty(false);
      setMessage('Modifications enregistrées.');
    }, JSON_AUTOSAVE_DELAY_MS);
  }, [dirty, draft, onApply]);

  const requestClose = useCallback(() => {
    if (!dirtyRef.current) {
      onClose();
      return;
    }
    const result = parsedRef.current;
    if (result.value) {
      onApply(result.value);
      dirtyRef.current = false;
      setDirty(false);
      onClose();
      return;
    }
    // eslint-disable-next-line no-alert -- an invalid draft would otherwise be lost silently
    if (window.confirm(t('Le JSON est invalide : fermer sans appliquer les modifications ?'))) onClose();
  }, [onApply, onClose]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setMessage('JSON copié.');
    } catch {
      setMessage('Copie impossible dans ce navigateur.');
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
              <p>{t('Édition avancée')}</p>
              <h2 id="sheet-json-title">{t('JSON de la fiche')}</h2>
            </div>
            <button type="button" className="json-drawer-close" aria-label={t('Fermer le JSON')} onClick={requestClose}>{t('×')}</button>
          </header>
          <div className="json-drawer-editor" aria-label={t('Éditeur JSON')}>
            <pre aria-hidden="true">{highlightJson(draft)}</pre>
            <textarea
              aria-label={t('JSON brut éditable')}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              value={draft}
              onChange={(event) => { setDraft(event.target.value); setDirty(true); setMessage(''); }}
              onScroll={(event) => {
                const pre = event.currentTarget.previousElementSibling;
                if (pre) { pre.scrollTop = event.currentTarget.scrollTop; pre.scrollLeft = event.currentTarget.scrollLeft; }
              }}
            />
          </div>
          <div className="json-drawer-footer">
            <p className={parsed.error ? 'json-drawer-error' : 'json-drawer-status'} role="status">
              {parsed.error ? `JSON invalide : ${parsed.error}` : (message || 'Sauvegarde automatique après 1 s sans saisie.')}
            </p>
            <div className="json-drawer-actions">
              <button type="button" onClick={copy}>{t('Copier tout')}</button>
            </div>
          </div>
        </aside>,
        document.body,
      )}
    </>
  );
}
