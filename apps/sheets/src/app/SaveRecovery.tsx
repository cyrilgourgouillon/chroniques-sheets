import { t } from '@/shared/i18n';
import './SaveRecovery.css';

interface SaveRecoveryProps {
  state: 'saved' | 'failed' | 'conflict';
  onRetrySave: () => void;
  onDownload: () => void;
  onDiscard: () => void;
}

export default function SaveRecovery({
  state, onRetrySave, onDownload, onDiscard,
}: SaveRecoveryProps) {
  if (state === 'saved') return null;
  return (
    <div className="save-recovery-banner" role="alert">
      <span>{t(state === 'conflict' ? 'characterDraftConflict' : 'saveFailed')}</span>
      <button type="button" className="sheet-button" onClick={onDownload}>{t('exportDraft')}</button>
      {state === 'failed' && <button type="button" className="sheet-button" onClick={onRetrySave}>{t('retry')}</button>}
      <button type="button" className="sheet-button" onClick={onDiscard}>{t('useSavedCharacter')}</button>
    </div>
  );
}
