import TextAreaField from '@/shared/ui/fields/TextAreaField';
import Modal from '@/shared/ui/common/Modal';
import { t } from '@/shared/i18n';
import AvatarEditor from './AvatarEditor';

export default function AppearancePanel({ open, onToggle }) {
  return (
    <div className="appearance-widget">
      <button
        type="button"
        className="sheet-tools-launcher appearance-launcher"
        aria-expanded={open}
        aria-controls="appearance-panel-dialog"
        onClick={onToggle}
      >
        <svg className="appearance-launcher-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2 14.6 9.4 22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2Z" /></svg>
        <span>{t('Apparence')}</span>
      </button>
      <Modal
        id="appearance-panel-dialog"
        isOpen={open}
        onClose={onToggle}
        presentation="popup"
        eyebrow={t('Personnage')}
        title={t('Apparence')}
        closeLabel={t('Fermer l’apparence')}
        className="app-modal-popup--appearance"
      >
        <section className="appearance-panel-content" id="appearance-panel-content">
          <AvatarEditor />
          <TextAreaField name="apparence" className="ef tall" placeholder={t('Décrivez l’apparence de votre personnage…')} />
        </section>
      </Modal>
    </div>
  );
}
