import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { parseSheet, serializeSheet } from '@/shared/sheet/model';
import './JsonDrawer.css';

const tokenPattern = /(\"(?:\\.|[^\"\\])*\"(?=\s*:)|\"(?:\\.|[^\"\\])*\"|-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b|\b(?:true|false|null)\b|[{}\[\],:])/g;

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
    else if (/^[{}\[\],:]$/.test(token)) kind = 'json-punctuation';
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
  const parsed = useMemo(() => {
    try {
      return { value: parseSheet(draft), error: '' };
    } catch (error) {
      return { value: null, error: error instanceof Error ? error.message : 'JSON invalide' };
    }
  }, [draft]);

  useEffect(() => {
    if (!dirty || parsed.error) return undefined;
    const timer = window.setTimeout(() => {
      onApply(parsed.value);
      setDirty(false);
      setMessage('Modifications enregistrées.');
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [dirty, onApply, parsed]);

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
          role="complementary"
          aria-labelledby="sheet-json-title"
        >
          <header className="json-drawer-header">
            <div>
              <p>Édition avancée</p>
              <h2 id="sheet-json-title">JSON de la fiche</h2>
            </div>
            <button type="button" className="json-drawer-close" aria-label="Fermer le JSON" onClick={onClose}>×</button>
          </header>
          <div className="json-drawer-editor" aria-label="Éditeur JSON">
            <pre aria-hidden="true">{highlightJson(draft)}</pre>
            <textarea
              aria-label="JSON brut éditable"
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
              <button type="button" onClick={copy}>Copier tout</button>
            </div>
          </div>
        </aside>,
        document.body,
      )}
    </>
  );
}
