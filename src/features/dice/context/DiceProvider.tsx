import type { ReactNode } from 'react';
import { DiceContext } from './DiceContext';
import { useDiceTray } from '../hooks/useDiceTray';

export default function DiceProvider({ children }: { children: ReactNode }) {
  return <DiceContext.Provider value={useDiceTray()}>{children}</DiceContext.Provider>;
}
