import { useEffect } from 'react';
import type { DiceSetId } from '../model/diceSets';

/** Long enough for the page to be there, or for a theme to be chosen among others. */
const DELAY_MS = 700;

/** The first throw is as quick as the next ones: the dice are made ready while the player reads the sheet. `dye` tells the colours of the d20 apart, and `hasScenes` whether anything plays for a natural 20 or a natural 1. */
export function useDiceWarmUp(dye: string, set: DiceSetId, hasScenes: boolean) {
  useEffect(() => {
    let isWanted = true;
    const timer = window.setTimeout(() => {
      Promise.all([import('../scene/warmUp'), import('../scene/diceThrow')])
        .then(([{ warmUpDice }]) => warmUpDice(set, () => isWanted, { hasScenes }))
        // Without WebGL there is nothing to prepare, and the throw says so itself.
        .catch(() => {});
    }, DELAY_MS);
    return () => {
      isWanted = false;
      window.clearTimeout(timer);
    };
  }, [dye, set, hasScenes]);
}
