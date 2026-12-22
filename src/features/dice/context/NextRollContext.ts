import { createContext, useContext } from 'react';
import type { RollMode } from '../model/dice';

/** The mode set aside for the next d20. It serves once, so that an advantage never lingers unnoticed. */
export interface NextRoll {
  mode: RollMode;
  setMode: (mode: RollMode) => void;
}

export const NextRollContext = createContext<NextRoll | null>(null);

/** Null in the views that do not offer the choice, such as the sheet. */
export const useNextRoll = () => useContext(NextRollContext);
