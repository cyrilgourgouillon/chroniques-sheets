import { useLayoutEffect, useRef, type RefObject } from 'react';
import { scrollBehavior } from '../utils/scrollTo';

const DURATION_MS = 180;

/** Elements marked `data-glide` slide to their new place instead of jumping there. */
export function useGlide(container: RefObject<HTMLElement | null>, order: string) {
  const places = useRef(new Map<string, DOMRect>());
  useLayoutEffect(() => {
    const before = places.current;
    const after = new Map<string, DOMRect>();
    container.current?.querySelectorAll<HTMLElement>('[data-glide]').forEach((element) => {
      element.getAnimations().forEach((animation) => animation.cancel());
      const name = element.dataset.glide ?? '';
      const place = element.getBoundingClientRect();
      const previous = before.get(name);
      after.set(name, place);
      if (!previous || scrollBehavior() === 'instant') return;
      const [x, y] = [previous.left - place.left, previous.top - place.top];
      if (x || y) element.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { duration: DURATION_MS, easing: 'ease-out' });
    });
    places.current = after;
  }, [container, order]);
}
