import { useMemo, useState, type ReactNode } from 'react';
import type { RollMode } from '../model/dice';
import { NextRollContext } from './NextRollContext';

export default function NextRollProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<RollMode>('normal');
  const value = useMemo(() => ({ mode, setMode }), [mode]);
  return <NextRollContext.Provider value={value}>{children}</NextRollContext.Provider>;
}
