import { useMemo, type ReactNode } from 'react';
import { SheetContext, type SheetContextValue } from './SheetContext';

export default function SheetProvider({
  data, update, apply, actionHistory, rollback, children,
}: SheetContextValue & { children: ReactNode }) {
  const value = useMemo(() => ({
    data, update, apply, actionHistory, rollback,
  }), [data, update, apply, actionHistory, rollback]);
  return <SheetContext.Provider value={value}>{children}</SheetContext.Provider>;
}
