import Modal from '@/shared/ui/common/Modal';
import { t } from '@/shared/i18n';
import { KEYBOARD_SHORTCUTS } from './data/keyboardShortcuts';

interface ShortcutsHelpProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onStartTour: () => void;
}

export default function ShortcutsHelp({
  isOpen, onToggle, onClose, onStartTour,
}: ShortcutsHelpProps) {
  return (
    <>
      <div className="shortcuts-widget">
        <button
          id="shortcuts-launcher"
          type="button"
          className="sheet-tools-launcher shortcuts-launcher"
          data-tooltip={t('shortcutsTooltip')}
          aria-expanded={isOpen}
          aria-controls="keyboard-shortcuts-dialog"
          aria-label={t('showKeyboardShortcuts')}
          onClick={onToggle}
        >
          <span aria-hidden="true">?</span>
          <span>{t('shortcutsTooltip')}</span>
        </button>
      </div>
      <Modal
        id="keyboard-shortcuts-dialog"
        isOpen={isOpen}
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
        <div className="shortcuts-tour-action">
          <button type="button" className="sheet-button" onClick={onStartTour}>
            <span aria-hidden="true">🧭</span>
            {t('quickTourStart')}
          </button>
        </div>
      </Modal>
    </>
  );
}
