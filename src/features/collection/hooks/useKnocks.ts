import { useEffect, useEffectEvent } from 'react';
import { readTaps } from '../model';

/** The d20 that opens the dice: at the bottom of the page, or above the bar of a phone. */
const D20 = '#dice-launcher, .chapters-die';

/** A way in that nothing mentions: a lot of insistence on the d20. */
export function useKnocks(onOpen: () => void) {
  const open = useEffectEvent(onOpen);
  useEffect(() => {
    let taps: readonly number[] = [];
    const onClick = ({ target }: MouseEvent) => {
      if (!(target instanceof Element && target.closest(D20))) return;
      const read = readTaps(taps, performance.now());
      taps = read.taps;
      if (read.isComplete) open();
    };
    window.addEventListener('click', onClick, true);
    return () => window.removeEventListener('click', onClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Effect Events are not dependencies
  }, []);
}
