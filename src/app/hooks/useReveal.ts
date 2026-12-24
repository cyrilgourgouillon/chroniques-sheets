import { useCallback, useEffect, useState } from 'react';
import type { Chapter } from '@/shared/sheet/sections';
import { scrollBehavior } from '@/shared/utils/scrollTo';

const HIGHLIGHT_MS = 1600;

/** On a phone some items are recalled in another chapter: the original comes first. */
const findTarget = (selector: string) => {
  const found = [...document.querySelectorAll<HTMLElement>(selector)];
  return found.find((element) => !element.closest('.phone-only')) ?? found[0];
};

/** Between the bar on top and the dice at the bottom. */
function isInSight(place: HTMLElement) {
  const { top, bottom } = place.getBoundingClientRect();
  const from = document.getElementById('toolbar')?.getBoundingClientRect().bottom ?? 0;
  const to = document.querySelector('.dock')?.getBoundingClientRect().top ?? window.innerHeight;
  return top >= from && bottom <= to;
}

/** What a glance lights up: a block is often taller than the page, so its title stands for it, and a closed list stays closed. */
function glanceTarget(target: HTMLElement) {
  const closed = target.closest<HTMLElement>('details:not([open])');
  if (closed) return closed;
  return (target.matches('.block') && target.querySelector<HTMLElement>('.block-head')) || null;
}

/**
 * Turns to the right chapter, opens what holds the target, then goes to it and lights it up. A glance only lights it
 * up, and goes there when it is out of sight: the focus stays where it is, with who is typing.
 */
export function useReveal(onShowChapter: (chapter: Chapter) => void) {
  const [request, setRequest] = useState<{ selector: string; isGlance: boolean } | null>(null);

  useEffect(() => {
    if (!request) return undefined;
    const target = findTarget(request.selector);
    if (!target) return undefined;
    const chapter = target.closest<HTMLElement>('[data-chapter]')?.dataset.chapter;
    if (chapter && !request.isGlance) onShowChapter(chapter as Chapter);
    const folded = target.closest('details');
    if (folded && !request.isGlance) folded.open = true;
    if (!request.isGlance && target.matches('.card-name[aria-expanded="false"]')) target.click();

    const place = (request.isGlance && glanceTarget(target)) || (target.closest<HTMLElement>('li, .ability') ?? target);
    let timer = 0;
    // Once the chapter and the card have been drawn.
    const frame = window.requestAnimationFrame(() => {
      if (!request.isGlance) target.focus({ preventScroll: true });
      if (!request.isGlance || !isInSight(place)) place.scrollIntoView({ behavior: scrollBehavior(), block: place.matches('.block, .block-head, .abilities') ? 'start' : 'center' });
      place.dataset.found = 'true';
      timer = window.setTimeout(() => delete place.dataset.found, HIGHLIGHT_MS);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      delete place.dataset.found;
    };
  }, [request, onShowChapter]);

  return useCallback((selector: string | null, isGlance = false) => setRequest(selector === null ? null : { selector, isGlance }), []);
}
