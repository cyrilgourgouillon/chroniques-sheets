import {
  lazy, Suspense, useState, type ReactNode,
} from 'react';
import { t } from '@/shared/i18n';
import { useEditing } from '@/shared/sheet/editing';
import { rowTitleField, type RowListKey } from '@/shared/sheet/rowLists';
import { useSheet } from '@/shared/sheet/SheetContext';
import { encyclopediaLink } from '@/shared/utils/encyclopediaLink';

const MarkdownPreview = lazy(() => import('@/shared/ui/fields/MarkdownPreview'));

/** A text of the sheet, laid out as Markdown. */
export function Prose({ value, className = '' }: { value: string; className?: string }) {
  return (
    <div className={`prose ${className}`.trim()}>
      <Suspense fallback={<p>{value}</p>}><MarkdownPreview value={value} /></Suspense>
    </div>
  );
}

export function Facts({ facts, className = '' }: { facts: readonly (readonly [term: string, value: string])[]; className?: string }) {
  if (!facts.length) return null;
  return (
    <dl className={`facts ${className}`.trim()}>
      {facts.map(([term, value]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface CardProps {
  list: RowListKey;
  row: number;
  title: string;
  /** A few words under the name, each in its own box. */
  tags?: readonly (string | false | undefined)[];
  body?: string;
  facts?: readonly (readonly [term: string, value: string])[];
  /** Whether it is put away at the end of its block. The format calls this field the combat summary. */
  away?: { field: string; value: boolean };
  searchable?: boolean;
  /** Closed, the card is nothing but a name: for what has nothing to roll nor to spend. */
  slim?: boolean;
  children?: ReactNode;
}

/** One card for each weapon, feature, spell or quest: its name, then what it does. The text opens on demand. */
export function Card({
  list, row, title, tags = [], body = '', facts = [], away, searchable = false, slim = false, children,
}: CardProps) {
  const { update } = useSheet();
  const { edit } = useEditing();
  const [open, setOpen] = useState(false);
  const name = title || t('untitled');
  const shown = tags.filter((tag): tag is string => Boolean(tag));
  return (
    <li className="card" data-open={open || undefined} data-slim={slim || undefined}>
      <button
        type="button"
        className="card-name reach"
        data-field={rowTitleField(list, row)}
        aria-expanded={open}
        title={t(open ? 'foldCard' : 'readCard')}
        onClick={() => setOpen(!open)}
      >
        <strong>{name}</strong>
        {(!slim || open) && shown.length > 0 && <span className="tags">{shown.map((tag) => <em key={tag}>{tag}</em>)}</span>}
      </button>
      {open && (
        <div className="card-body">
          <div className="card-links">
            <button type="button" aria-label={t('editNamed', { name })} onClick={() => edit({ kind: 'row', list, row })}>{t('modify')}</button>
            {away && <button type="button" onClick={() => update(away.field, String(away.value))}>{t(away.value ? 'keepAtHand' : 'putAway')}</button>}
            {searchable && title && <a href={encyclopediaLink(title)} target="_blank" rel="noreferrer">{t('seeOnAidedd')}</a>}
          </div>
          {body && <Prose value={body} />}
          <Facts facts={facts} />
        </div>
      )}
      {children}
    </li>
  );
}

/** What is put away stays there, folded on its names. */
export function Away({ label, names, children }: { label: string; names: string[]; children: ReactNode }) {
  if (!names.length) return null;
  return (
    <details className="away">
      <summary>
        <span>{label}</span>
        {` ${names.join(', ')}`}
      </summary>
      <ul className="cards">{children}</ul>
    </details>
  );
}
