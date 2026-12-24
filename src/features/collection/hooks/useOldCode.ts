import { useEffect, useEffectEvent } from 'react';
import { isTyping } from '@/shared/hooks/usePageKeys';
import { readCode } from '../model';

const readers = new Set<() => void>();

/** For who wrote it in the search. */
export const writeOldCode = () => readers.forEach((read) => read());

/** A very old code, typed on the keyboard or written in the search. Nothing mentions it. */
export function useOldCode(onTyped: () => void) {
  const typed = useEffectEvent(onTyped);
  useEffect(() => {
    let keys: readonly string[] = [];
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      const code = readCode(keys, event.key);
      keys = code.isComplete ? [] : code.keys;
      if (!code.isCommitted) return;
      // The last two letters also open a window each.
      event.preventDefault();
      event.stopImmediatePropagation();
      if (code.isComplete) typed();
    };
    const onWritten = () => typed();
    readers.add(onWritten);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      readers.delete(onWritten);
      window.removeEventListener('keydown', onKeyDown, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Effect Events are not dependencies
  }, []);
}
