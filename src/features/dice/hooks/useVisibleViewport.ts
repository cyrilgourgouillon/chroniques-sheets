import { useLayoutEffect, type RefObject } from 'react';

/** Keeps a fixed element over the visible part of the page. Safari's toolbars move it without resizing the document. */
export function useVisibleViewport(element: RefObject<HTMLElement | null>, active: boolean) {
  useLayoutEffect(() => {
    const target = element.current;
    const viewport = window.visualViewport;
    if (!active || !target || !viewport) return undefined;
    const sync = () => {
      target.style.left = `${viewport.offsetLeft}px`;
      target.style.top = `${viewport.offsetTop}px`;
      target.style.width = `${viewport.width}px`;
      target.style.height = `${viewport.height}px`;
    };
    sync();
    viewport.addEventListener('resize', sync);
    viewport.addEventListener('scroll', sync);
    return () => {
      viewport.removeEventListener('resize', sync);
      viewport.removeEventListener('scroll', sync);
    };
  }, [element, active]);
}
