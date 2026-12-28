import { useEffect, useState } from 'react';
import { FROG_LASTS, PACE_MS } from '@/features/appearance';
import { prefersStillness } from '@chroniques/dice-3d/graphics';
import { useMagic } from './magic';

/** For who asked for fewer animations: the frog, sitting. */
const STILL_AT = 12;

/** The moment of the spell, in pictures, for as long as the character is a frog. */
export function useFrog() {
  const { frogs } = useMagic();
  const [before] = useState(frogs);
  const [moment, setMoment] = useState<number>();
  useEffect(() => {
    if (frogs === before) return undefined;
    const isStill = prefersStillness();
    let at = 0;
    setMoment(isStill ? STILL_AT : 0);
    const timer = window.setInterval(() => {
      at += 1;
      if (at >= FROG_LASTS) {
        window.clearInterval(timer);
        setMoment(undefined);
      } else if (!isStill) setMoment(at);
    }, PACE_MS);
    return () => window.clearInterval(timer);
  }, [frogs, before]);
  return moment;
}
