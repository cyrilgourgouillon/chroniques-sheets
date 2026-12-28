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
    >
      <p>{t('quickTourFirstCharacterPrompt')}</p>
      <footer className="app-modal-foot">
        <button type="button" className="secondary" onClick={onDismiss}>{t('quickTourPromptNo')}</button>
        <button
          type="button"
          className="primary"
          onClick={() => {
            onDismiss();
            onStartTour();
          }}
        >
          {t('quickTourPromptYes')}
        </button>
      </footer>
    </Modal>
  );
}
