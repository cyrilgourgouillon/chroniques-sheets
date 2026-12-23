import { useEffect, useEffectEvent } from 'react';
import { isTyping } from '@/shared/hooks/usePageKeys';
import { readCode, readTaps } from '../model';

export type Secret = 'code' | 'taps';

/** The d20 that opens the dice: at the bottom of the page, or in the middle of the bar of a phone. */
const D20 = '#dice-launcher, .chapters-die';

/** Two ways in that nothing mentions: a code on the keyboard, or a lot of insistence on the d20. */
export function useSecret(onOpen: (secret: Secret) => void) {
  const open = useEffectEvent(onOpen);
  useEffect(() => {
    let keys: readonly string[] = [];
    let taps: readonly number[] = [];
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      const code = readCode(keys, event.key);
      keys = code.isComplete ? [] : code.keys;
      if (!code.isCommitted) return;
      // The last two letters also open a window each.
      event.preventDefault();
      event.stopImmediatePropagation();
      if (code.isComplete) open('code');
    };
    const onClick = ({ target }: MouseEvent) => {
      if (!(target instanceof Element && target.closest(D20))) return;
      const read = readTaps(taps, performance.now());
      taps = read.taps;
      if (read.isComplete) open('taps');
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('click', onClick, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Effect Events are not dependencies
  }, []);
}
