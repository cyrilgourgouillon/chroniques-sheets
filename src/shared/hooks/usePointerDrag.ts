import {
  useEffect, useEffectEvent, useRef, type PointerEvent as ReactPointerEvent,
} from 'react';

/** Below this distance, a press is a click. */
const DRAG_THRESHOLD_PX = 5;
/** Close to an edge, the page scrolls by itself, faster as the pointer nears it. */
const SCROLL_EDGE_PX = 70;
const FASTEST_SCROLL_PX = 14;

export interface Held {
  id: string;
  /** Where the thing was held, so that it does not jump under the pointer. */
  holdX: number;
  holdY: number;
  width: number;
}

interface PointerDragOptions {
  /** Called on each move once the press has become a drag, and while the page scrolls under a still pointer. */
  onDrag: (held: Held, x: number, y: number) => void;
  /** `keep` is false when Escape or the system gives the thing back. */
  onRelease: (keep: boolean) => void;
  /** What scrolls near the edges. The page without one. */
  getScroller?: () => Element | null | undefined;
}

interface Press extends Held {
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  dragging: boolean;
}

const scrollSpeed = (distance: number) => Math.round(FASTEST_SCROLL_PX * Math.min(1, 1 - distance / SCROLL_EDGE_PX));

/** Follows a mouse, a pen or a finger from the press to the release. What moves, and where to, is up to the caller. */
export function usePointerDrag({ onDrag, onRelease, getScroller }: PointerDragOptions) {
  const press = useRef<Press | null>(null);
  const frame = useRef(0);

  const scrollNearEdges = useEffectEvent(() => {
    const held = press.current;
    if (!held?.dragging) return;
    const scroller = getScroller?.();
    const { top, bottom } = scroller?.getBoundingClientRect() ?? { top: 0, bottom: window.innerHeight };
    let step = 0;
    if (held.y < top + SCROLL_EDGE_PX) step = -scrollSpeed(Math.max(0, held.y - top));
    else if (held.y > bottom - SCROLL_EDGE_PX) step = scrollSpeed(Math.max(0, bottom - held.y));
    if (step) {
      (scroller ?? window).scrollBy({ top: step, behavior: 'instant' });
      onDrag(held, held.x, held.y);
    }
  });
  const stop = () => {
    window.cancelAnimationFrame(frame.current);
    press.current = null;
  };
  const onMove = useEffectEvent((event: PointerEvent) => {
    const held = press.current;
    if (!held || event.pointerId !== held.pointerId) return;
    held.x = event.clientX;
    held.y = event.clientY;
    if (!held.dragging) {
      if (Math.hypot(held.x - held.startX, held.y - held.startY) < DRAG_THRESHOLD_PX) return;
      held.dragging = true;
      const loop = () => {
        scrollNearEdges();
        frame.current = window.requestAnimationFrame(loop);
      };
      frame.current = window.requestAnimationFrame(loop);
    }
    event.preventDefault();
    onDrag(held, held.x, held.y);
  });
  const onEnd = useEffectEvent((event: PointerEvent) => {
    const held = press.current;
    if (!held || event.pointerId !== held.pointerId) return;
    const { dragging } = held;
    stop();
    if (dragging) onRelease(event.type === 'pointerup');
  });
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !press.current?.dragging) return;
    // Escape gives the thing back instead of closing the window around it.
    event.preventDefault();
    event.stopPropagation();
    stop();
    onRelease(false);
  });

  useEffect(() => {
    const move = (event: PointerEvent) => onMove(event);
    const end = (event: PointerEvent) => onEnd(event);
    const key = (event: KeyboardEvent) => onKeyDown(event);
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('keydown', key, true);
    return () => {
      window.cancelAnimationFrame(frame.current);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      window.removeEventListener('keydown', key, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Effect Events are not dependencies
  }, []);

  /** Begins with a press on `element`, or on the handle that stands for it. */
  return (id: string, event: ReactPointerEvent<HTMLElement>, element: Element = event.currentTarget) => {
    if (event.button !== 0) return;
    const place = element.getBoundingClientRect();
    press.current = {
      id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      holdX: event.clientX - place.left,
      holdY: event.clientY - place.top,
      width: place.width,
      dragging: false,
    };
    // A captured finger would keep sending its moves to an element that changes place.
    if (event.target instanceof Element && event.target.hasPointerCapture(event.pointerId)) event.target.releasePointerCapture(event.pointerId);
  };
}
