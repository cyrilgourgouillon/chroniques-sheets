import { useEffect, useRef, useState } from 'react';
import {
  addCharacter, clearCharacterDraft, downloadRawFile, downloadSheet, InvalidCollection, recoverCollection,
} from '@/shared/sheet/model';
import Modal from '@/shared/ui/common/Modal';
import { t, useLanguage } from '@/shared/i18n';
import CharacterWorkspace from './CharacterWorkspace';
import { useCharacterCollection } from './hooks/useCharacterCollection';
import { useStatusMessage } from './hooks/useStatusMessage';

// eslint-disable-next-line no-alert -- use the native confirmation for destructive operations
const confirmAction = (message: string) => window.confirm(message);

export default function App() {
  const language = useLanguage();
  const roster = useCharacterCollection();
  const [status, notify] = useStatusMessage();
  const statusRef = useRef<HTMLSpanElement>(null);
  const [recoveryFailed, setRecoveryFailed] = useState(false);
  const previousId = useRef<string | null>(null);
  const { error } = roster;
  const journal = error ? null : roster.drafts[0];
  const raw = error instanceof InvalidCollection ? error.raw : null;
  const recoveryMessage = raw === null ? 'collectionOperationFailed' as const : 'collectionRecovery' as const;
  const migrationMessage = error?.cause ? 'migrationFailed' as const : recoveryMessage;

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t('appTitle');
  }, [language]);

  useEffect(() => {
    const element = statusRef.current;
    if (element.matches(':popover-open')) element.hidePopover();
    if (status.message) element.showPopover();
  }, [status.message]);

  useEffect(() => {
    if (roster.loading || error || journal) return;
    const id = roster.selected?.id ?? null;
    if (previousId.current !== null && previousId.current !== id) {
      document.getElementById('roster-launcher')?.focus({ preventScroll: true });
    }
    previousId.current = id;
  }, [roster.loading, roster.selected, error, journal]);

  const recover = async () => {
    if (!confirmAction(t('resetCollectionPrompt'))) return;
    try {
      const next = await recoverCollection(raw);
      roster.accept(next);
      roster.choose(next);
      setRecoveryFailed(false);
    } catch {
      setRecoveryFailed(true);
    }
  };

  const resolveJournal = async (restore: boolean) => {
    if (!journal) return;
    if (restore && journal.payload) {
      try {
        const { data } = journal.payload;
        const next = await roster.change((current) => addCharacter(current, data));
        roster.choose(next);
      } catch {
        setRecoveryFailed(true);
        return;
      }
    } else if (!confirmAction(t('discardDraftPrompt'))) return;
    clearCharacterDraft(journal);
    roster.setDrafts((drafts) => drafts.filter((draft) => draft !== journal));
    setRecoveryFailed(false);
  };

  return (
    <>
      {roster.loading ? <p role="status">{t('loadingCharacters')}</p> : (
        <CharacterWorkspace key={roster.selected?.id ?? 'empty'} roster={roster} notify={notify} />
      )}
      <span
        ref={statusRef}
        id="save-status"
        popover="manual"
        data-tone={status.tone}
        className={status.message ? 'show' : undefined}
        role="status"
      >
        {status.message}
      </span>
      <Modal
        isOpen={Boolean(error)}
        onClose={() => {}}
        title={raw === null || error?.cause ? t('collectionUnavailable') : t('unreadableSave')}
        eyebrow={t('recovery')}
        className="app-modal--recovery"
        dismissible={false}
      >
        <div className="save-recovery-copy">
          <p>{t(migrationMessage)}</p>
          {recoveryFailed && <p role="alert">{t('collectionOperationFailed')}</p>}
          <div className="save-recovery-actions">
            {raw !== null && (
              <button type="button" className="sheet-button" onClick={() => downloadRawFile(raw, 'fiche-secours.json')}>{t('downloadRawBackup')}</button>
            )}
            <button type="button" className="sheet-button" onClick={roster.retry}>{t('retry')}</button>
            {raw !== null && !error?.cause && (
              <button type="button" className="sheet-button" onClick={recover}>{t('startWithABlankSheet')}</button>
            )}
          </div>
        </div>
      </Modal>
      <Modal
        isOpen={Boolean(journal)}
        onClose={() => {}}
        title={t('archivedDraft')}
        className="app-modal--recovery"
        dismissible={false}
      >
        <div className="save-recovery-copy">
          <p>{t('archivedDraftHelp')}</p>
          {recoveryFailed && <p role="alert">{t('collectionOperationFailed')}</p>}
          <div className="save-recovery-actions">
            {journal && (
              <button
                type="button"
                className="sheet-button"
                onClick={() => {
                  if (journal.payload) downloadSheet(journal.payload.data);
                  else downloadRawFile(journal.raw, 'brouillon-secours.json');
                }}
              >
                {t('exportDraft')}
              </button>
            )}
            {journal?.payload && (
              <button type="button" className="sheet-button" onClick={() => resolveJournal(true)}>{t('restoreDraftCopy')}</button>
            )}
            <button type="button" className="sheet-button" onClick={() => resolveJournal(false)}>{t('discardDraft')}</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
