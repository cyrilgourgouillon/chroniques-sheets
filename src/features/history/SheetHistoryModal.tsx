import Modal from '@/shared/ui/common/Modal';
import { useSheet } from '@/shared/sheet/SheetContext';
import { useArmedAction } from '@/shared/hooks/useArmedAction';
import { diffText, type SheetHistoryEntry } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';

import { t, useLanguage } from '@/shared/i18n';

interface SheetHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function formatValue(value: unknown): string {
  if (value === undefined || value === null || value === '') return t('empty');
  if (value === true) return t('yes');
  if (value === false) return t('no');
  const text = typeof value === 'string' ? value : JSON.stringify(value) ?? String(value);
  return text.length > 120 ? `${text.slice(0, 117)}…` : text;
}

function HistoryEntry({
  entry, rollback,
}: { entry: SheetHistoryEntry<SheetData>; rollback: (id: string) => void }) {
  const language = useLanguage();
  const { armed, trigger, disarm } = useArmedAction(() => rollback(entry.id));

  return (
    <li className="history-entry">
      <div className="history-entry-heading">
        <span className="history-entry-title">{entry.label}</span>
        <time dateTime={new Date(entry.timestamp).toISOString()}>
          {new Date(entry.timestamp).toLocaleString(language === 'fr' ? 'fr-FR' : 'en-US')}
        </time>
      </div>
      <ul className="history-changes">
        {entry.changes.map(({
          field, before, after, beforePresent, afterPresent, textArea,
        }) => (
          <li key={field}>
            <strong>{field.replaceAll('_', ' ')}</strong>
            {textArea && typeof before === 'string' && typeof after === 'string' ? (
              <code className="history-text-diff">
                {diffText(before, after).map((segment, index) => (
                  <span className={`history-diff-${segment.type}`} key={`${segment.type}-${index}`}>
                    {segment.text}
                  </span>
                ))}
              </code>
            ) : (
              <>
                <span className={beforePresent ? 'history-value-removed' : 'history-value-empty'}>
                  {formatValue(before)}
                </span>
                <span aria-hidden="true">→</span>
                <span className={afterPresent ? 'history-value-added' : 'history-value-empty'}>
                  {formatValue(after)}
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
      <button
        type="button"
        className={`history-rollback${armed ? ' armed' : ''}`}
        aria-label={armed
          ? t('confirmRollbackTo', { label: entry.label })
          : t('rollbackTo', { label: entry.label })}
        title={armed ? t('confirmRollback') : t('rollbackToVersion')}
        onClick={trigger}
        onBlur={disarm}
        onMouseLeave={disarm}
      >
        {armed ? t('confirmQuestion') : t('rollback')}
      </button>
    </li>
  );
}

export default function SheetHistoryModal({ isOpen, onClose }: SheetHistoryModalProps) {
  const { actionHistory, rollback } = useSheet();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('actionHistory')}
      eyebrow={t('chronicles')}
      closeLabel={t('closeHistory')}
      className="app-modal--history"
    >
      <p className="history-description">{t('historyHelp')}</p>
      {actionHistory.length ? (
        <ol className="history-list">
          {actionHistory.map((entry) => (
            <HistoryEntry key={entry.id} entry={entry} rollback={rollback} />
          ))}
        </ol>
      ) : (
        <p className="history-empty">{t('noChangesInHistory')}</p>
      )}
    </Modal>
  );
}
