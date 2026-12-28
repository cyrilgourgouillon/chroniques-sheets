import {
  memo, useCallback, useMemo, useState,
} from 'react';
import { t, useLanguage, type Language } from '@/shared/i18n';
import { diffText, MAX_HISTORY_ENTRIES, type SheetHistoryEntry } from '@/shared/sheet/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { SheetData } from '@/shared/sheet/types';
import Icon from '@/shared/ui/common/Icon';
import Modal from '@/shared/ui/common/Modal';
import { describeAction } from './model/actionLine';
import type { NamedChange } from './model/changeNames';

interface SheetHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Entry = SheetHistoryEntry<SheetData>;

/** Folded, an action says the essential. */
const SHOWN_CHANGES = 2;
/** A replaced sheet changes everything: the first lines are enough to recognise it. */
const MOST_CHANGES = 12;

/** Before a change, folded: just enough to know where it is. */
const LEAD = 22;
const leadOf = (text: string) => (text.length > LEAD + 2 ? `…${text.slice(-LEAD)}` : text);

/** Only what was written or erased, with a few words around it. Folded, it starts with the first change: there are only two lines. */
function ChangedText({ before = '', after = '', isWhole }: { before?: string; after?: string; isWhole: boolean }) {
  const segments = diffText(before, after);
  const first = segments.findIndex(({ type }) => type !== 'context');
  const shown = isWhole || first < 1 ? segments : [{ type: 'context' as const, text: leadOf(segments.slice(0, first).map(({ text }) => text).join('')) }, ...segments.slice(first)];
  return (
    <p className="history-text" data-whole={isWhole || undefined}>
      {shown.map((segment, index) => {
        const key = `${segment.type}-${index}`;
        if (segment.type === 'removed') return <del key={key}>{segment.text}</del>;
        return segment.type === 'added' ? <ins key={key}>{segment.text}</ins> : <span key={key}>{segment.text}</span>;
      })}
    </p>
  );
}

function ChangedValues({ change, isWhole }: { change: NamedChange; isWhole: boolean }) {
  const {
    before, after, isText, items,
  } = change;
  if (items) {
    return items.map((item) => (item.sign === null ? (
      <span key={item.text}>
        {`${item.was} → `}
        <b>{item.text}</b>
      </span>
    ) : <span key={item.text} data-sign={item.sign}>{`${item.sign} ${item.text}`}</span>));
  }
  if (before === undefined || after === undefined) return null;
  if (isText) return <ChangedText before={before} after={after} isWhole={isWhole} />;
  return (
    <span>
      {`${before || t('empty')} → `}
      <b>{after || t('empty')}</b>
    </span>
  );
}

/** For an action alone, with one more, or with several. */
const GO_LABELS = {
  undo: ['undoAction', 'undoTwoActions', 'undoActions'],
  redo: ['redoAction', 'redoTwoActions', 'redoActions'],
} as const;

interface HistoryRowProps {
  entry: Entry;
  language: Language;
  /** How many actions go along with this one, itself included. */
  count: number;
  isUndone: boolean;
  /** It would go with the one that is being aimed at. */
  isAimed: boolean;
  /** Left out when the action above has the same. */
  time?: string;
  onGo: (id: string, isUndone: boolean) => void;
  onAim: (id: string | null) => void;
}

const HistoryRow = memo(({
  entry, language, count, isUndone, isAimed, time, onGo, onAim,
}: HistoryRowProps) => {
  const [isWhole, setIsWhole] = useState(false);
  const {
    kind, icon, title, delta, tone, changes,
  // The words follow the language.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  } = useMemo(() => describeAction(entry), [entry, language]);
  const shown = changes.slice(0, isWhole ? MOST_CHANGES : SHOWN_CHANGES);
  const left = changes.length - shown.length;
  const canUnfold = changes.length > SHOWN_CHANGES || changes.some(({ isText }) => isText);
  const isOneSubject = new Set(changes.map(({ subject }) => subject)).size === 1;
  const label = [title, delta].filter(Boolean).join(' ');
  const goLabel = t(GO_LABELS[isUndone ? 'redo' : 'undo'][Math.min(count, 3) - 1], { label, count: count - 1 });
  const aim = () => onAim(entry.id);
  const leave = () => onAim(null);
  return (
    <li className="history-entry" data-kind={kind} data-undone={isUndone || undefined} data-aimed={isAimed || undefined}>
      <span className="history-icon"><Icon name={icon} /></span>
      <div className="history-what">
        <strong>{title}</strong>
        {changes.length > 0 && (
          <ul>
            {shown.map((change) => {
              // Alone, the title has already said it.
              const name = [isOneSubject && title.startsWith(change.subject) ? '' : change.subject, change.detail].filter(Boolean).join(', ');
              return (
                <li key={change.id}>
                  {name && <span>{name}</span>}
                  <ChangedValues change={change} isWhole={isWhole} />
                </li>
              );
            })}
          </ul>
        )}
        {canUnfold && (
          <button type="button" className="history-more" aria-expanded={isWhole} onClick={() => setIsWhole(!isWhole)}>
            {!isWhole && left > 0 ? t('historyMore', { count: left }) : t(isWhole ? 'historyLess' : 'historyWhole')}
          </button>
        )}
        {isWhole && left > 0 && <p className="aside">{t('otherChanges', { count: left })}</p>}
      </div>
      <div className="history-side">
        {delta && <b data-tone={tone}>{delta}</b>}
        {time && <time dateTime={new Date(entry.timestamp).toISOString()}>{time}</time>}
      </div>
      <button
        type="button"
        className="history-go"
        aria-label={goLabel}
        title={goLabel}
        onClick={() => onGo(entry.id, isUndone)}
        onPointerEnter={({ pointerType }) => { if (pointerType !== 'touch') aim(); }}
        onPointerLeave={leave}
        onFocus={({ currentTarget }) => { if (currentTarget.matches(':focus-visible')) aim(); }}
        onBlur={leave}
      >
        <Icon name={isUndone ? 'redo' : 'undo'} />
        {count > 1 && <span>{count}</span>}
      </button>
    </li>
  );
});
HistoryRow.displayName = 'HistoryRow';

/**
 * The line of time of the sheet, the latest first. What was undone stays on it, above the place where the sheet is. All
 * of it always shows: an action that was hidden would be undone along with the others, and nobody would know.
 */
function Timeline() {
  const {
    actionHistory, undoneActions, rollback, redo,
  } = useSheet();
  const language = useLanguage();
  const [aimed, setAimed] = useState<string | null>(null);
  const actions = useMemo(() => [...undoneActions, ...actionHistory], [undoneActions, actionHistory]);
  const go = useCallback((id: string, isUndone: boolean) => {
    // It is done: nothing is being aimed at until the mouse moves.
    setAimed(null);
    (isUndone ? redo : rollback)(id);
  }, [redo, rollback]);
  const aimedAt = actions.findIndex(({ id }) => id === aimed);
  const here = undoneActions.length;
  const clock = useMemo(() => new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'en-US', { hour: '2-digit', minute: '2-digit' }), [language]);

  let lastTime = '';
  const rows = actions.map((entry, index) => {
    const isUndone = index < here;
    const now = clock.format(entry.timestamp);
    const time = now === lastTime ? undefined : now;
    lastTime = now;
    return (
      <HistoryRow
        key={entry.id}
        entry={entry}
        language={language}
        count={isUndone ? here - index : index - here + 1}
        isUndone={isUndone}
        isAimed={aimedAt >= 0 && (isUndone ? index >= aimedAt && aimedAt < here : index <= aimedAt && aimedAt >= here)}
        time={time}
        onGo={go}
        onAim={setAimed}
      />
    );
  });
  return (
    <>
      <ol className="history-list">
        {rows.slice(0, here)}
        {here > 0 && (
          <li className="history-here">
            <strong>{t('historyHere')}</strong>
            <span>{t('historyHereHint')}</span>
          </li>
        )}
        {rows.slice(here)}
      </ol>
      <p className="visually-hidden" role="status">{here > 0 ? t(here > 1 ? 'historyUndoneCount' : 'historyUndoneOne', { count: here }) : ''}</p>
    </>
  );
}

export default function SheetHistoryModal({ isOpen, onClose }: SheetHistoryModalProps) {
  const { actionHistory, undoneActions } = useSheet();
  const isEmpty = !actionHistory.length && !undoneActions.length;
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('actionHistory')} closeLabel={t('closeHistory')} className="app-modal--history">
      {/* Each action compares its texts: closed, none of them is to be drawn again at each letter typed. */}
      {isOpen && !isEmpty && <Timeline />}
      {isEmpty && <p>{t('noChangesInHistory')}</p>}
      <p className="hint">{t('historyHelp', { max: MAX_HISTORY_ENTRIES })}</p>
    </Modal>
  );
}
