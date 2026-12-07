import Modal from '@/shared/ui/common/Modal';
import { t } from '@/shared/i18n';
import { KEYBOARD_SHORTCUTS } from './data/keyboardShortcuts';

export default function ShortcutsHelp({ open, onToggle, onClose }) {
  return (
    <>
      <div className="shortcuts-widget">
        <button
          type="button"
          className="sheet-tools-launcher shortcuts-launcher"
          aria-expanded={open}
          aria-controls="keyboard-shortcuts-dialog"
          aria-label={t('Afficher les raccourcis clavier')}
          onClick={onToggle}
        >
          <span aria-hidden="true">{t('?')}</span>
        </button>
      </div>
      <Modal
        id="keyboard-shortcuts-dialog"
        isOpen={open}
        onClose={onClose}
        eyebrow={t('Guide rapide')}
        title={t('Raccourcis clavier')}
        closeLabel={t('Fermer les raccourcis')}
        className="app-modal--shortcuts"
      >
        <ul className="keyboard-shortcut-list">
          {KEYBOARD_SHORTCUTS.map(({ key, action }) => (
            <li key={key}>
              <span>{action}</span>
              <kbd>{key}</kbd>
            </li>
          ))}
        </ul>
        <p className="shortcuts-note">{t('Les raccourcis lettre, / et ? sont inactifs pendant la saisie. Ctrl / ⌘ + K et Ctrl / ⌘ + > restent actifs.')}</p>
      </Modal>
    </>
  );
}
