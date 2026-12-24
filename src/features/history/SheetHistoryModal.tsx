import { useArmedAction } from '@/shared/hooks/useArmedAction';
import { t, useLanguage } from '@/shared/i18n';
import { diffText, type SheetHistoryEntry } from '@/shared/sheet/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { SheetData } from '@/shared/sheet/types';
import Modal from '@/shared/ui/common/Modal';
import { historyTitle, namedChanges, type NamedChange } from './model/changeNames';

interface SheetHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** A replaced sheet changes everything: the first lines are enough to recognise it. */
const SHOWN_CHANGES = 6;
const LONGEST_VALUE = 120;
const shorten = (text: string) => (text.length > LONGEST_VALUE ? `${text.slice(0, LONGEST_VALUE - 3)}…` : text);

function ChangedValues({ before, after, isText }: NamedChange) {
  if (before === undefined || after === undefined) return null;
  if (isText) {
    return (
      <p className="history-text">
        {diffText(before, after).map((segment, index) => {
          const key = `${segment.type}-${index}`;
          if (segment.type === 'removed') return <del key={key}>{segment.text}</del>;
          return segment.type === 'added' ? <ins key={key}>{segment.text}</ins> : <span key={key}>{segment.text}</span>;
        })}
      </p>
    );
  }
  return (
    <span className="history-values">
      <del>{shorten(before) || t('empty')}</del>
      <span aria-hidden="true"> → </span>
      <ins>{shorten(after) || t('empty')}</ins>
    </span>
  );
}

function HistoryEntry({ entry, rollback }: { entry: SheetHistoryEntry<SheetData>; rollback: (id: string) => void }) {
  const language = useLanguage();
  const { armed, trigger, disarm } = useArmedAction(() => rollback(entry.id));
  const label = historyTitle(entry);
  const changes = namedChanges(entry);
  const shown = changes.length > SHOWN_CHANGES + 1 ? changes.slice(0, SHOWN_CHANGES) : changes;
  const isOneSubject = new Set(changes.map(({ subject }) => subject)).size === 1 && !entry.label;
  const time = new Date(entry.timestamp);

  return (
    <li className="history-entry">
      <time dateTime={time.toISOString()}>{time.toLocaleTimeString(language === 'fr' ? 'fr-FR' : 'en-US', { hour: '2-digit', minute: '2-digit' })}</time>
      <div>
        <strong>{label}</strong>
        <ul>
          {shown.map((change) => {
            const name = [isOneSubject ? '' : change.subject, change.detail].filter(Boolean).join(', ');
            return (
              <li key={change.id}>
                {name && <span>{name}</span>}
                <ChangedValues {...change} />
              </li>
            );
          })}
          {shown.length < changes.length && <li>{t('otherChanges', { count: changes.length - shown.length })}</li>}
        </ul>
      </div>
      <button
        type="button"
        className="history-rollback"
        data-armed={armed || undefined}
        aria-label={t(armed ? 'confirmRollbackTo' : 'rollbackTo', { label })}
        title={t(armed ? 'confirmRollback' : 'rollbackToVersion')}
        onClick={trigger}
        onBlur={disarm}
        onMouseLeave={disarm}
      >
        {t(armed ? 'confirmQuestion' : 'rollback')}
      </button>
    </li>
  );
}

export default function SheetHistoryModal({ isOpen, onClose }: SheetHistoryModalProps) {
  const { actionHistory, rollback } = useSheet();
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('actionHistory')} closeLabel={t('closeHistory')} className="app-modal--history">
      {/* Each entry compares its texts: closed, none of them is to be drawn again at each letter typed. */}
      {isOpen && actionHistory.length > 0 && (
        <ol className="history-list">
          {actionHistory.map((entry) => <HistoryEntry key={entry.id} entry={entry} rollback={rollback} />)}
        </ol>
      )}
      {!actionHistory.length && <p>{t('noChangesInHistory')}</p>}
      <p className="hint">{t('historyHelp')}</p>
    </Modal>
  );
}
