import { PALETTE_EXAMPLES } from '@/features/search';
import { t, useLanguage } from '@/shared/i18n';
import Icon from '@/shared/ui/common/Icon';
import Modal from '@/shared/ui/common/Modal';
import ShortcutKeys from '@/shared/ui/common/ShortcutKeys';
import { SHORTCUT_GROUPS } from './shortcuts';

interface ShortcutsHelpProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onStartTour: () => void;
  /** Opens the palette with an example already typed. */
  onTryExample: (query: string) => void;
}

export default function ShortcutsHelp({
  isOpen, onToggle, onClose, onStartTour, onTryExample,
}: ShortcutsHelpProps) {
  const language = useLanguage();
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
        title={t('keyboardShortcuts')}
        closeLabel={t('closeShortcuts')}
        className="app-modal--shortcuts"
      >
        <div className="shortcuts-help">
          <section className="shortcuts-examples" aria-labelledby="shortcuts-examples-title">
            <h3 id="shortcuts-examples-title">{t('typedCommands')}</h3>
            <p>{t('typedCommandsHelp')}</p>
            <ul>
              {PALETTE_EXAMPLES.map(({ query, meaningKey }) => (
                <li key={meaningKey}>
                  <button type="button" aria-label={t('tryExample', { query: query[language], meaning: t(meaningKey) })} onClick={() => onTryExample(query[language])}>
                    <code>{query[language]}</code>
                    <span>{t(meaningKey)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <div className="shortcuts-groups">
            {SHORTCUT_GROUPS.map(({ id, titleKey, shortcuts }) => (
              <section key={id} aria-labelledby={`shortcuts-${id}-title`}>
                <h3 id={`shortcuts-${id}-title`}>{t(titleKey)}</h3>
                <dl>
                  {shortcuts.map(({ keys, or, actionKey }) => (
                    <div key={actionKey}>
                      <dt>{t(actionKey)}</dt>
                      <dd>
                        <ShortcutKeys keys={keys} />
                        {or && <ShortcutKeys keys={or} />}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
            <p className="shortcuts-note">{t('keyboardShortcutsHelp')}</p>
          </div>
          <button type="button" className="sheet-button shortcuts-tour" onClick={onStartTour}>
            <Icon name="tour" />
            {t('quickTourStart')}
          </button>
        </div>
      </Modal>
    </>
  );
}
