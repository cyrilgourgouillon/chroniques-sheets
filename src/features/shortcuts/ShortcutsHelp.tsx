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
          data-tooltip={t('shortcutsTooltip')}
          aria-expanded={open}
          aria-controls="keyboard-shortcuts-dialog"
          aria-label={t('showKeyboardShortcuts')}
          onClick={onToggle}
        >
          <span aria-hidden="true">?</span>
        </button>
      </div>
      <Modal
        id="keyboard-shortcuts-dialog"
        isOpen={open}
        onClose={onClose}
        eyebrow={t('quickGuide')}
        title={t('keyboardShortcuts')}
        closeLabel={t('closeShortcuts')}
        className="app-modal--shortcuts"
      >
        <ul className="keyboard-shortcut-list">
          {KEYBOARD_SHORTCUTS.map(({ key, actionKey }) => (
            <li key={key}>
              <span>{t(actionKey)}</span>
              <kbd>{key === 'Échap' ? t('esc') : key}</kbd>
            </li>
          ))}
        </ul>
        <p className="shortcuts-note">{t('keyboardShortcutsHelp')}</p>
      </Modal>
    </>
  );
}
