import { useCallback, useEffect, useState } from 'react';
import { sectionAnchor } from '@/shared/sheet/sections';
import type { TileId } from '@/shared/sheet/tileLayout';

function focusSection(section: TileId) {
  const panel = document.getElementById(sectionAnchor(section));
  panel?.focus({ preventScroll: true });
  panel?.scrollIntoView({ block: 'start' });
}

/** The current section, or the button that opens the list on a small screen. */
function focusNavigation() {
  const nav = document.getElementById('sheet-navigation');
  const shortcuts = Array.from(nav?.querySelectorAll<HTMLElement>(
    '[aria-current="location"], #sheet-mobile-sections-toggle, button[aria-controls^="section-"]',
  ) ?? []).filter((button) => button.getClientRects().length);
  const shortcut = shortcuts.find((button) => button.hasAttribute('aria-current'))
    ?? shortcuts.find((button) => button.id === 'sheet-mobile-sections-toggle')
    ?? shortcuts[0];
  shortcut?.focus();
}

/** Moves the focus once the sheet has rendered: panels close and sections unfold on the way. */
export function useSectionNavigation() {
  const [request, setRequest] = useState<{ section: TileId | null } | null>(null);

  useEffect(() => {
    if (!request) return undefined;
    const frame = window.requestAnimationFrame(() => {
      if (request.section) focusSection(request.section);
      else focusNavigation();
      setRequest(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [request]);

  return {
    goToSection: useCallback((section: TileId) => setRequest({ section }), []),
    goToNavigation: useCallback(() => setRequest({ section: null }), []),
  };
}
