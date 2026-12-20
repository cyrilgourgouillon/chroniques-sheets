import {
  useEffect, useMemo, useRef, useState,
} from 'react';
import { SECTIONS, sectionAnchor } from '@/shared/sheet/sections';
import { orderedTiles, type TileId } from '@/shared/sheet/tileLayout';
import { useTileLayout } from '@/shared/hooks/useTileLayout';
import { t, useLanguage } from '@/shared/i18n';

const NAV_ICON_PATHS: Record<TileId, string[]> = {
  header: ['M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z', 'M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2'],
  combat: ['M5 19 19 5', 'm7 5 2 2', 'm5 7 2 2', 'm17 15 2 2', 'm15 17 2 2', 'M5 5l4 4'],
  caracteristiques: ['M12 3 20 7v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4Z', 'm8 12 2.5 2.5L16 9'],
  armes: ['M5 19 19 5', 'm14 5 5 5', 'm5 14 5 5', 'M4 20l4-1'],
  capacites: ['m12 3 2.4 5.2L20 10l-5.6 1.8L12 17l-2.4-5.2L4 10l5.6-1.8L12 3Z', 'M19 15v4', 'M17 17h4'],
  emplacements_sorts: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'],
  sorts: ['M5 4h5a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H5z', 'M19 4h-3a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h3z'],
  pieces: ['M12 3v18', 'M17 7.5c0-1.4-1.8-2.5-4.5-2.5S8 6.1 8 7.5s1.8 2.5 4.5 2.5S17 11.1 17 12.5 15.2 15 12.5 15 8 13.9 8 12.5', 'M5 19h14'],
  equipement: ['M5 8h14l1 12H4L5 8Z', 'M9 8V6a3 3 0 0 1 6 0v2', 'M9 12v1', 'M15 12v1'],
  maitrises: ['M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z', 'm9 12 2 2 4-4'],
  quetes: ['M5 21V4', 'M5 5c5-3 9 3 14 0v10c-5 3-9-3-14 0'],
  notes: ['M6 4h12v16H6z', 'M9 8h6', 'M9 12h6', 'M9 16h4'],
};

function SectionIcon({ id }: { id: TileId }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {NAV_ICON_PATHS[id].map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}

export default function SheetNav({
  onJump, mobileToolsOpen, onToggleMobileTools,
}: {
  onJump: (id: TileId) => void;
  mobileToolsOpen: boolean;
  onToggleMobileTools: (keyboardActivation: boolean) => void;
}) {
  useLanguage();
  const layout = useTileLayout();
  const sections = useMemo(() => orderedTiles(layout).map(
    (id) => SECTIONS.find((section) => section.id === id),
  ).filter((section) => section !== undefined), [layout]);
  const [compact, setCompact] = useState(false);
  const [visible, setVisible] = useState<string[]>([]);
  const [mobileSectionsOpen, setMobileSectionsOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const sectionToggleRef = useRef<HTMLButtonElement>(null);
  const sectionListRef = useRef<HTMLUListElement>(null);
  const shortcuts = sections.filter(({ id }) => id === 'header' || id === 'combat');

  useEffect(() => {
    if (mobileToolsOpen) setMobileSectionsOpen(false);
  }, [mobileToolsOpen]);

  useEffect(() => {
    if (!mobileSectionsOpen) return undefined;
    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !navRef.current?.contains(event.target)) setMobileSectionsOpen(false);
    };
    const dismissWithEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !sectionToggleRef.current?.getClientRects().length) return;
      event.preventDefault();
      event.stopPropagation();
      setMobileSectionsOpen(false);
      sectionToggleRef.current.focus({ preventScroll: true });
    };
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', dismissWithEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', dismissWithEscape);
    };
  }, [mobileSectionsOpen]);

  useEffect(() => {
    const panels = sections.flatMap(({ id }) => {
      const panel = document.getElementById(sectionAnchor(id));
      return panel ? [panel] : [];
    });
    const toolbar = document.getElementById('toolbar');
    const nav = navRef.current;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const top = Math.max(0, toolbar?.getBoundingClientRect().bottom ?? 0);
      const bottom = nav && getComputedStyle(nav).position === 'fixed'
        ? nav.getBoundingClientRect().top
        : window.innerHeight;
      const intersecting = panels.filter((panel) => {
        const rect = panel.getBoundingClientRect();
        return rect.bottom > top && rect.top < bottom;
      });
      // An explicit jump keeps precedence while its focused panel is on screen.
      const focused = intersecting.find((panel) => panel === document.activeElement);
      if (focused) intersecting.unshift(...intersecting.splice(intersecting.indexOf(focused), 1));
      const next = intersecting.map((panel) => panel.id);
      setVisible((current) => (current.join() === next.join() ? current : next));
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(schedule);
    panels.forEach((panel) => observer.observe(panel));
    if (nav) observer.observe(nav);
    if (toolbar) observer.observe(toolbar);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    document.addEventListener('focusin', schedule);
    schedule();

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('focusin', schedule);
    };
  }, [sections]);

  const renderSection = ({ id, labelKey }: (typeof sections)[number]) => {
    const anchor = sectionAnchor(id);
    const label = t(labelKey);
    return (
      <li key={id}>
        <button
          type="button"
          className="sheet-nav-link"
          aria-controls={anchor}
          aria-label={label}
          title={label}
          data-visible={visible.includes(anchor) || undefined}
          aria-current={visible[0] === anchor ? 'location' : undefined}
          onClick={() => {
            setMobileSectionsOpen(false);
            onJump(id);
          }}
        >
          <SectionIcon id={id} />
          <span className="sheet-nav-label">{label}</span>
        </button>
      </li>
    );
  };

  return (
    <nav
      ref={navRef}
      id="sheet-navigation"
      className="sheet-nav"
      aria-label={t('sheetNavigation')}
      data-compact={compact}
      data-sections-open={mobileSectionsOpen || undefined}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMobileSectionsOpen(false);
      }}
    >
      <button
        type="button"
        className="sheet-nav-toggle"
        aria-label={t('showSectionLabels')}
        aria-pressed={!compact}
        title={t(compact ? 'showSectionLabels' : 'hideSectionLabels')}
        onClick={() => setCompact((current) => !current)}
      >
        <span className="sheet-nav-label">{t('sectionsNavigation')}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 5h16v14H4zM9 5v14" />
          <path d={compact ? 'm13 9 3 3-3 3' : 'm16 9-3 3 3 3'} />
        </svg>
      </button>
      <ul className="sheet-nav-shortcuts">{shortcuts.map(renderSection)}</ul>
      <button
        ref={sectionToggleRef}
        type="button"
        id="sheet-mobile-sections-toggle"
        className="sheet-nav-link sheet-mobile-sections-toggle"
        aria-expanded={mobileSectionsOpen}
        aria-controls="sheet-section-list"
        onClick={(event) => {
          setMobileSectionsOpen(!mobileSectionsOpen);
          if (mobileSectionsOpen || event.detail !== 0) return;
          window.requestAnimationFrame(() => {
            const list = sectionListRef.current;
            const link = list?.querySelector<HTMLButtonElement>('[aria-current="location"]')
              ?? list?.querySelector<HTMLButtonElement>('button');
            link?.focus();
          });
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          {mobileSectionsOpen
            ? <path d="M6 6l12 12M18 6 6 18" />
            : <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />}
        </svg>
        <span>{t('sectionsNavigation')}</span>
      </button>
      <ul ref={sectionListRef} id="sheet-section-list" className="sheet-nav-links">
        {sections.map(renderSection)}
      </ul>
      <button
        type="button"
        id="sheet-mobile-tools-toggle"
        className="sheet-nav-link sheet-mobile-tools-toggle"
        aria-expanded={mobileToolsOpen}
        aria-controls="sheet-tools"
        aria-label={t(mobileToolsOpen ? 'backToSections' : 'showSheetTools')}
        onClick={(event) => onToggleMobileTools(event.detail === 0)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          {mobileToolsOpen
            ? <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
            : <path d="M4 12h.01M12 12h.01M20 12h.01" strokeWidth="3" />}
        </svg>
        <span>{t(mobileToolsOpen ? 'sectionsNavigation' : 'sheetToolsLabel')}</span>
      </button>
    </nav>
  );
}
