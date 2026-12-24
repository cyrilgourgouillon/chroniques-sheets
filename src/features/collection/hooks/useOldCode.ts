import { useEffect, useEffectEvent } from 'react';
import { isTyping } from '@/shared/hooks/usePageKeys';
import { keyOfTouch, readCode } from '../model';

/** A very old code, typed on the keyboard or drawn with a finger. Nothing mentions it. */
export function useOldCode(onTyped: () => void) {
  const typed = useEffectEvent(onTyped);
  useEffect(() => {
    let keys: readonly string[] = [];
    let start: { x: number; y: number } | null = null;
    const read = (event: Event, key: string) => {
      const code = readCode(keys, key);
      keys = code.isComplete ? [] : code.keys;
      if (!code.isCommitted) return;
      // The last two letters also open a window each, and the last two taps would press what lies under the finger.
      if (event.cancelable) event.preventDefault();
      event.stopImmediatePropagation();
      if (code.isComplete) typed();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      read(event, event.key);
    };
    const onTouchStart = ({ touches, target }: TouchEvent) => {
      start = touches.length === 1 && !isTyping(target) ? { x: touches[0].clientX, y: touches[0].clientY } : null;
    };
    const onTouchEnd = (event: TouchEvent) => {
      const [finger] = event.changedTouches;
      const key = start && finger && keyOfTouch(finger.clientX - start.x, finger.clientY - start.y, keys.at(-1));
      start = null;
      if (key) read(event, key);
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('touchstart', onTouchStart, { capture: true, passive: true });
    window.addEventListener('touchend', onTouchEnd, { capture: true, passive: false });
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('touchstart', onTouchStart, true);
      window.removeEventListener('touchend', onTouchEnd, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Effect Events are not dependencies
  }, []);
}
