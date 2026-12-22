import Modal from '@/shared/ui/common/Modal';
import { t } from '@/shared/i18n';

export default function FirstCharacterTourPrompt({ isOpen, onDismiss, onStartTour }: {
  isOpen: boolean; onDismiss: () => void; onStartTour: () => void;
}) {
  return (
    <Modal
      id="first-character-tour-prompt"
      isOpen={isOpen}
      onClose={onDismiss}
      eyebrow={t('quickGuide')}
      title={t('quickTourFirstCharacterTitle')}
      closeLabel={t('closeWindow')}
      className="app-modal--first-character-tour"
    >
      <p>{t('quickTourFirstCharacterPrompt')}</p>
      <div className="quick-tour-invitation-actions">
        <button type="button" className="sheet-button" onClick={onDismiss}>{t('quickTourPromptNo')}</button>
        <button
          type="button"
          className="sheet-button quick-tour-invitation-yes"
          onClick={() => {
            onDismiss();
            onStartTour();
          }}
        >
          {t('quickTourPromptYes')}
        </button>
      </div>
    </Modal>
  );
}
