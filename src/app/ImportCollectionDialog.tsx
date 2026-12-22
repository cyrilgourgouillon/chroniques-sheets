import Modal from '@/shared/ui/common/Modal';
import { t } from '@/shared/i18n';

/** A collection backup can be merged with the characters of the browser, or replace them. */
export default function ImportCollectionDialog({
  isOpen, busy, onImport, onClose,
}: { isOpen: boolean; busy: boolean; onImport: (replaceAll: boolean) => void; onClose: () => void }) {
  return (
    <Modal isOpen={isOpen} onClose={() => { if (!busy) onClose(); }} title={t('importCollectionTitle')} initialFocus="#merge-characters">
      <div className="roster-actions">
        <button type="button" id="merge-characters" className="sheet-button" disabled={busy} onClick={() => onImport(false)}>{t('mergeCharactersLabel')}</button>
        <button type="button" className="sheet-button" disabled={busy} onClick={() => onImport(true)}>{t('replaceCharactersLabel')}</button>
      </div>
    </Modal>
  );
}
