import {
  memo, useEffect, useRef, type ReactNode,
} from 'react';
import { Features, Notes, Quests } from '@/features/campaign';
import {
  Abilities, Band, Proficiencies, Skills, Story,
} from '@/features/character';
import { Weapons } from '@/features/combat';
import { Bag, HandyItems } from '@/features/inventory';
import type { ColumnBlock, PageColumns } from '@/features/layout';
import { Spells } from '@/features/magic';
import { useTileLayout } from '@/shared/hooks/useTileLayout';
import { useLanguage } from '@/shared/i18n';
import type { Chapter } from '@/shared/sheet/sections';
import { orderedTiles } from '@/shared/sheet/tileLayout';
import SheetFooter from './SheetFooter';

interface SheetPageProps {
  theme: string;
  columns: PageColumns;
  chapter: Chapter;
  /** The band has scrolled away: the top bar takes over its essentials. */
  onBandHidden: (hidden: boolean) => void;
}

const TOP_BAR_HEIGHT = 56;

/** The whole character on one page. The biggest part of the app: it is only drawn again when the sheet changes, not when a window opens over it. */
function SheetPage({
  theme, columns, chapter, onBandHidden,
}: SheetPageProps) {
  // Its words follow the language, which nothing else would tell it.
  useLanguage();
  const band = useRef<HTMLDivElement>(null);
  const shown = orderedTiles(useTileLayout());
  const checks = shown.includes('caracteristiques');

  useEffect(() => {
    if (!band.current) return undefined;
    // The last one: on a busy machine, several changes come at once.
    const observer = new IntersectionObserver((entries) => onBandHidden(!entries[entries.length - 1].isIntersecting), { rootMargin: `-${TOP_BAR_HEIGHT}px 0px 0px` });
    observer.observe(band.current);
    return () => observer.disconnect();
  }, [onBandHidden]);

  const blocks: Record<ColumnBlock, ReactNode> = {
    armes: <Weapons key="armes" />,
    capacites: <Features key="capacites" />,
    sorts: <Spells key="sorts" />,
    equipement: <Bag key="equipement" coins={shown.includes('pieces')} />,
    header: <Story key="header" />,
    maitrises: <Proficiencies key="maitrises" />,
    quetes: <Quests key="quetes" />,
    notes: <Notes key="notes" />,
  };
  return (
    <>
      <div ref={band} className="band-place" data-current={chapter}><Band theme={theme} /></div>
      <div className="sheet" data-current={chapter} data-checks={checks || undefined}>
        {checks && (
          <>
            <Abilities />
            <Skills />
          </>
        )}
        <div className="column">
          {columns.left.map((block) => blocks[block])}
          <HandyItems />
        </div>
        <div className="column">{columns.right.map((block) => blocks[block])}</div>
      </div>
      <SheetFooter />
    </>
  );
}

export default memo(SheetPage);
