import type { ReactNode } from 'react';
import { PALETTE_EXAMPLE_GROUPS } from '@/features/search';
import { t, useLanguage } from '@/shared/i18n';
import Icon from '@/shared/ui/common/Icon';
import Modal from '@/shared/ui/common/Modal';
import ShortcutKeys from '@/shared/ui/common/ShortcutKeys';
import { SHORTCUT_GROUPS } from './shortcuts';

interface ShortcutsHelpProps {
  isOpen: boolean;
  onClose: () => void;
  onStartTour: () => void;
  /** Opens the palette with an example already typed. */
  onTryExample: (query: string) => void;
  /** The very last line of what can be typed. */
  children?: ReactNode;
}

export default function ShortcutsHelp({
  isOpen, onClose, onStartTour, onTryExample, children,
}: ShortcutsHelpProps) {
  const language = useLanguage();
  return (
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
          {PALETTE_EXAMPLE_GROUPS.map(({ titleKey, examples }, group) => (
            <div key={titleKey}>
              <h4>{t(titleKey)}</h4>
              <ul>
                {examples.map(({ query, meaningKey }) => (
                  <li key={meaningKey}>
                    <button type="button" aria-label={t('tryExample', { query: query[language], meaning: t(meaningKey) })} onClick={() => onTryExample(query[language])}>
                      <code>{query[language]}</code>
                      <span>{t(meaningKey)}</span>
                    </button>
                  </li>
                ))}
                {children && group === PALETTE_EXAMPLE_GROUPS.length - 1 && <li>{children}</li>}
              </ul>
            </div>
          ))}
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
  );
}
