import type { ReactNode } from 'react';
import { TourGuides, type TourId } from '@/features/navigation';
import { PALETTE_EXAMPLE_GROUPS } from '@/features/search';
import { t, useLanguage } from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';
import Modal from '@/shared/ui/common/Modal';
import ShortcutKeys from '@/shared/ui/common/ShortcutKeys';
import { GROUPS_WITHOUT_SINGLE_KEYS, SHORTCUT_GROUPS } from './shortcuts';

interface ShortcutsHelpProps {
  isOpen: boolean;
  onClose: () => void;
  onStartTour: (tour: TourId) => void;
  /** Opens the palette with an example already typed. */
  onTryExample: (query: string) => void;
  /** The very last line of what can be typed. */
  children?: ReactNode;
}

export default function ShortcutsHelp({
  isOpen, onClose, onStartTour, onTryExample, children,
}: ShortcutsHelpProps) {
  const language = useLanguage();
  const { keyShortcuts } = usePreferences();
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
        <TourGuides onStart={onStartTour} />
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
          {(keyShortcuts ? SHORTCUT_GROUPS : GROUPS_WITHOUT_SINGLE_KEYS).map(({ id, titleKey, shortcuts }) => (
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
          <p className="shortcuts-note">{t(keyShortcuts ? 'keyboardShortcutsHelp' : 'keyShortcutsOff')}</p>
        </div>
      </div>
    </Modal>
  );
}
