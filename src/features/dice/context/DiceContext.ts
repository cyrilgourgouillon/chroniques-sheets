import { createContext, useContext } from 'react';
import type { useDiceTray } from '../hooks/useDiceTray';

export type DiceTrayState = ReturnType<typeof useDiceTray>;

export const DiceContext = createContext<DiceTrayState | null>(null);

export const useDice = (): DiceTrayState => {
  const dice = useContext(DiceContext);
  if (!dice) throw new Error('useDice must be used within a DiceProvider');
  return dice;
};
