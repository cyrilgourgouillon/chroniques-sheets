import { useEffect, useEffectEvent } from 'react';
import { readTaps } from '@/features/collection';

/** The die beside the name of the app. It looks like a drawing, and stays one under the mouse. */
const LOGO = '.bar-brand svg';

/** Counts the taps on the logo. Twenty of them in a row, and it starts to roll. */
export function useLogoTaps(onComplete: () => void) {
  const complete = useEffectEvent(onComplete);

  useEffect(() => {
    let taps: readonly number[] = [];
    const onClick = ({ target }: MouseEvent) => {
      if (!(target instanceof Element && target.closest(LOGO))) return;
      const read = readTaps(taps, performance.now());
      taps = read.taps;
      if (read.isComplete) complete();
    };
    window.addEventListener('click', onClick, true);
    return () => window.removeEventListener('click', onClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Effect Events are not dependencies
  }, []);
}
