import {
  useEffect, useMemo, useRef, useState,
} from 'react';
import { SECTIONS, sectionAnchor } from '@/shared/sheet/sections';
import { SECTION_ICON_PATHS } from '@/shared/sheet/sectionIcons';
import { orderedTiles, type TileId } from '@/shared/sheet/tileLayout';
import { useTileLayout } from '@/shared/hooks/useTileLayout';
import { t, useLanguage } from '@/shared/i18n';

function SectionIcon({ id }: { id: TileId }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {SECTION_ICON_PATHS[id].map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}

export default function SheetNav({
  onJump, mobileToolsOpen, onShowMobileSections,
}: {
  onJump: (id: TileId) => void;
  mobileToolsOpen: boolean;
  onShowMobileSections: () => void;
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
    const rail = nav?.parentElement;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const top = Math.max(0, toolbar?.getBoundingClientRect().bottom ?? 0);
      const bottom = rail && getComputedStyle(rail).position === 'fixed'
        ? rail.getBoundingClientRect().top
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
      <button
        ref={sectionToggleRef}
        type="button"
        id="sheet-mobile-sections-toggle"
        className="sheet-nav-link sheet-mobile-sections-toggle"
        aria-expanded={mobileSectionsOpen}
        aria-controls="sheet-section-list"
        onClick={(event) => {
          setMobileSectionsOpen(!mobileSectionsOpen);
          if (mobileSectionsOpen) return;
          onShowMobileSections();
          if (event.detail !== 0) return;
          window.requestAnimationFrame(() => {
            const list = sectionListRef.current;
            const link = list?.querySelector<HTMLButtonElement>('[aria-current="location"]')
              ?? list?.querySelector<HTMLButtonElement>('button');
            link?.focus();
          });
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
        </svg>
        <span>{t('sectionsNavigation')}</span>
      </button>
      <ul ref={sectionListRef} id="sheet-section-list" className="sheet-nav-links">
        {sections.map(renderSection)}
      </ul>
    </nav>
  );
}
