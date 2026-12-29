import { useMemo, type ReactNode } from 'react';
import { SheetContext, type SheetContextValue } from './SheetContext';

export default function SheetProvider({
  data, update, apply, actionHistory, undoneActions, rollback, redo, children,
}: SheetContextValue & { children: ReactNode }) {
  const value = useMemo(() => ({
    data, update, apply, actionHistory, undoneActions, rollback, redo,
  }), [data, update, apply, actionHistory, undoneActions, rollback, redo]);
  return <SheetContext.Provider value={value}>{children}</SheetContext.Provider>;
}
