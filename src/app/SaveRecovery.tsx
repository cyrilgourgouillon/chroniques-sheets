import Modal from '@/shared/ui/common/Modal';
import './SaveRecovery.css';

import { t } from '@/shared/i18n';

interface SaveRecoveryProps {
  saveFailed: boolean;
  onRetrySave: () => void;
  corruptRecovery: { raw: string; preserved: boolean } | null;
  onDownloadCorrupt: () => void;
  onDiscardCorrupt: () => void;
}

/**
 * Persistent save/recovery controls. Unlike a transient toast, these stay
 * available until the user acts: a failed save needs a retry and a corrupt
 * payload must not be overwritten without an explicit decision.
 */
export default function SaveRecovery({
  saveFailed, onRetrySave, corruptRecovery, onDownloadCorrupt, onDiscardCorrupt,
}: SaveRecoveryProps) {
  return (
    <>
      {saveFailed && !corruptRecovery && (
        <div className="save-recovery-banner" role="alert">
          <span>{t('saveFailed')}</span>
          <button type="button" className="sheet-button" onClick={onRetrySave}>{t('retry')}</button>
        </div>
      )}
      <Modal
        isOpen={Boolean(corruptRecovery)}
        onClose={() => {}}
        title={t('unreadableSave')}
        eyebrow={t('recovery')}
        className="app-modal--recovery"
        dismissible={false}
      >
        <div className="save-recovery-copy">
          <p>
            {t('damagedSaveMessage')}
            {' '}
            {corruptRecovery?.preserved
              ? 'une copie brute a été conservée dans le stockage du navigateur.'
              : 'la copie de secours n’a pas pu être écrite dans le stockage du navigateur.'}
          </p>
          <p>{t('backupRecoveryHelp')}</p>
          <div className="save-recovery-actions">
            <button type="button" className="sheet-button" onClick={onDownloadCorrupt}>{t('downloadRawBackup')}</button>
            <button type="button" className="sheet-button save-recovery-discard" onClick={onDiscardCorrupt}>{t('startWithABlankSheet')}</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
