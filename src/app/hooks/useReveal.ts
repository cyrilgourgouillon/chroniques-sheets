import { useCallback, useEffect, useState } from 'react';
import type { Chapter } from '@/shared/sheet/sections';
import { scrollBehavior } from '@/shared/utils/scrollTo';

const HIGHLIGHT_MS = 1600;

/** On a phone some items are recalled in another chapter: the original comes first. */
const findTarget = (selector: string) => {
  const found = [...document.querySelectorAll<HTMLElement>(selector)];
  return found.find((element) => !element.closest('.phone-only')) ?? found[0];
};

/** Turns to the right chapter, opens what holds the target, then goes to it and lights it up. */
export function useReveal(onShowChapter: (chapter: Chapter) => void) {
  const [request, setRequest] = useState<{ selector: string } | null>(null);

  useEffect(() => {
    if (!request) return undefined;
    const target = findTarget(request.selector);
    if (!target) return undefined;
    const chapter = target.closest<HTMLElement>('[data-chapter]')?.dataset.chapter;
    if (chapter) onShowChapter(chapter as Chapter);
    const folded = target.closest('details');
    if (folded) folded.open = true;
    if (target.matches('.card-name[aria-expanded="false"]')) target.click();

    const place = target.closest<HTMLElement>('li, .ability') ?? target;
    let timer = 0;
    // Once the chapter and the card have been drawn.
    const frame = window.requestAnimationFrame(() => {
      target.focus({ preventScroll: true });
      place.scrollIntoView({ behavior: scrollBehavior(), block: place.matches('.block, .abilities') ? 'start' : 'center' });
      place.dataset.found = 'true';
      timer = window.setTimeout(() => delete place.dataset.found, HIGHLIGHT_MS);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      delete place.dataset.found;
    };
  }, [request, onShowChapter]);

  return useCallback((selector: string) => setRequest({ selector }), []);
}
