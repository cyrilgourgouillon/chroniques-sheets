import { createContext, useContext } from 'react';
import type { RollMode } from '@chroniques/dice-core';

/** The mode set aside for the next d20. It serves once, so that an advantage never lingers unnoticed. */
export interface NextRoll {
  mode: RollMode;
  setMode: (mode: RollMode) => void;
}

export const NextRollContext = createContext<NextRoll | null>(null);

export function useNextRoll() {
  const nextRoll = useContext(NextRollContext);
  if (!nextRoll) throw new Error('useNextRoll must be used within a DiceProvider');
  return nextRoll;
}
