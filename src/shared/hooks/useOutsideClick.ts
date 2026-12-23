import { useEffect, type RefObject } from 'react';

/** What lies over the page belongs to nobody: a click there is not a click outside. */
const OVERLAYS = 'dialog, [popover]';

/**
 * Runs before what was clicked reacts, which may then open something else. A text selected up to
 * the outside, a page that is scrolled with a finger and the keyboard are no such clicks.
 */
export function useOutsideClick(box: RefObject<HTMLElement | null>, onOutside: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined;
    const isOutside = ({ target }: Event) => target instanceof Element && !box.current?.contains(target) && !target.closest(OVERLAYS);
    let hasStarted = false;
    const onPointerDown = (event: PointerEvent) => { hasStarted = event.button === 0 && isOutside(event); };
    const onClick = (event: MouseEvent) => {
      if (hasStarted && isOutside(event)) onOutside();
      hasStarted = false;
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('click', onClick, true);
    };
  }, [box, onOutside, enabled]);
}
