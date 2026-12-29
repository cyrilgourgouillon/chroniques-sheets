import { LauncherDie } from '@/features/dice';
import { t, type TranslationKey } from '@/shared/i18n';
import type { Chapter } from '@/shared/sheet/sections';
import Icon, { type IconName } from '@/shared/ui/common/Icon';

const CHAPTERS: readonly { id: Chapter; labelKey: TranslationKey; icon: IconName }[] = [
  { id: 'tests', labelKey: 'chapterChecks', icon: 'caracteristiques' },
  { id: 'combat', labelKey: 'chapterCombat', icon: 'armes' },
  { id: 'magie', labelKey: 'magicBlock', icon: 'sorts' },
  { id: 'sac', labelKey: 'bag', icon: 'equipement' },
  { id: 'histoire', labelKey: 'chapterStory', icon: 'quetes' },
];

const RISE = 'M0 45.5C16 45.5 26.5 39.2 31 26A37 37 0 0 1 101 26C105.5 39.2 116 45.5 132 45.5';

interface ChaptersProps {
  current: Chapter;
  /** A character without spells has one page less. */
  magic: boolean;
  diceOpen: boolean;
  onChoose: (chapter: Chapter) => void;
  onToggleDice: () => void;
}

/** On a phone, the sheet is read one chapter at a time, with the dice above the middle of the bar. */
export default function Chapters({
  current, magic, diceOpen, onChoose, onToggleDice,
}: ChaptersProps) {
  const chapters = CHAPTERS.filter(({ id }) => id !== 'magie' || magic);
  const link = ({ id, labelKey, icon }: typeof chapters[number]) => (
    <button key={id} type="button" aria-current={current === id ? 'page' : undefined} onClick={() => onChoose(id)}>
      <Icon name={icon} />
      {t(labelKey)}
    </button>
  );
  return (
    <nav className="tabs chapters" aria-label={t('chapters')}>
      {chapters.map(link)}
      <button type="button" className="chapters-die" aria-label={t('diceRoller')} aria-expanded={diceOpen} aria-controls="dice-tray" onClick={onToggleDice}>
        {/* The thread of gold leaves the bar, goes over the die and comes back. */}
        <svg className="chapters-rise" viewBox="0 0 132 46" aria-hidden="true" focusable="false">
          <path d={`${RISE}V46H0Z`} />
          <path d={RISE} />
        </svg>
        <LauncherDie />
      </button>
    </nav>
  );
}
