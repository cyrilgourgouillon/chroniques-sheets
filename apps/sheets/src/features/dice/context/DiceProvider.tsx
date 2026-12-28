import { useMemo, useState, type ReactNode } from 'react';
import type { RollMode } from '@chroniques/dice-core';
import { useDiceTray } from '../hooks/useDiceTray';
import { DiceContext } from './DiceContext';
import { NextRollContext } from './NextRollContext';

export default function DiceProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<RollMode>('normal');
  const nextRoll = useMemo(() => ({ mode, setMode }), [mode]);
  return (
    <DiceContext.Provider value={useDiceTray()}>
      <NextRollContext.Provider value={nextRoll}>{children}</NextRollContext.Provider>
    </DiceContext.Provider>
  );
}
