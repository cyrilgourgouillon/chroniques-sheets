import type { KeyboardEvent } from 'react';
import { t, type TranslationKey } from '@/shared/i18n';
import Icon, { type IconName } from '@/shared/ui/common/Icon';

const PAGES = [
  { id: 'appearance', labelKey: 'settingsAppearance', icon: 'palette' },
  { id: 'display', labelKey: 'display', icon: 'screen' },
  { id: 'dice', labelKey: 'settingsDice', icon: 'die' },
  { id: 'throws', labelKey: 'settingsThrows', icon: 'throw' },
  { id: 'layout', labelKey: 'settingsLayout', icon: 'panels' },
] as const satisfies readonly { id: string; labelKey: TranslationKey; icon: IconName }[];

export type SettingsPage = (typeof PAGES)[number]['id'];

export const tabIdOf = (page: SettingsPage) => `settings-tab-${page}`;

/** From the tab that has the focus to the one that the key asks for. */
const placeAfter = (key: string, place: number) => {
  if (key === 'ArrowDown' || key === 'ArrowRight') return (place + 1) % PAGES.length;
  if (key === 'ArrowUp' || key === 'ArrowLeft') return (place + PAGES.length - 1) % PAGES.length;
  if (key === 'Home') return 0;
  return key === 'End' ? PAGES.length - 1 : undefined;
};

/** The summary: tabs along the edge of the page, like those of a binder. */
export default function SettingsNav({ page, panelId, onPick }: { page: SettingsPage; panelId: string; onPick: (page: SettingsPage) => void }) {
  const onKeyDown = (event: KeyboardEvent) => {
    const next = PAGES[placeAfter(event.key, PAGES.findIndex(({ id }) => id === page)) ?? -1];
    if (!next) return;
    event.preventDefault();
    onPick(next.id);
    document.getElementById(tabIdOf(next.id))?.focus();
  };
  return (
    <div className="settings-nav" role="tablist" aria-label={t('settingsPages')} tabIndex={-1} onKeyDown={onKeyDown}>
      {PAGES.map(({ id, labelKey, icon }) => (
        <button key={id} type="button" role="tab" id={tabIdOf(id)} aria-selected={id === page} aria-controls={panelId} tabIndex={id === page ? 0 : -1} onClick={() => onPick(id)}>
          <Icon name={icon} />
          {t(labelKey)}
        </button>
      ))}
    </div>
  );
}
