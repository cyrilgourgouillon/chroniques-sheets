import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { scrollBehavior } from '@/shared/utils/scrollTo';
import { textOr } from './summaryText';

export interface SummaryShortcut {
  label: string;
  anchor: string;
}

const goTo = (anchor?: string) => {
  const behavior = scrollBehavior();
  if (anchor) document.getElementById(anchor)?.scrollIntoView({ behavior, block: 'start' });
  else window.scrollTo({ behavior, top: 0 });
};

/** Phones only: hit points always in sight, and each part of the summary one tap away. */
export default function SummaryShortcuts({ shortcuts }: { shortcuts: SummaryShortcut[] }) {
  const { data } = useSheet();
  return (
    <nav className="summary-shortcuts" aria-label={t('combatShortcuts')}>
      <button type="button" onClick={() => goTo()}>
        <span>{t('hitPointsShort')}</span>
        {' '}
        <b>{`${textOr(data.points_vie_actuel)}/${textOr(data.points_vie_max)}`}</b>
      </button>
      {shortcuts.map(({ label, anchor }) => (
        <button key={anchor} type="button" onClick={() => goTo(anchor)}>{label}</button>
      ))}
    </nav>
  );
}
