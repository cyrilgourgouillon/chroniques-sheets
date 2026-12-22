import { createContext, useContext, type PointerEvent } from 'react';

type Press = PointerEvent<HTMLElement>;

export type RowMove = 'first' | 'up' | 'down' | 'last';

interface Sortable {
  /** Rows shown, in order. Filters may leave some of the list out. */
  rows: readonly number[];
  titleOf: (row: number) => string;
  hold: (row: number, press: Press) => void;
  move: (row: number, move: RowMove) => void;
}

export const SortableContext = createContext<Sortable | null>(null);

export function useSortable() {
  const sortable = useContext(SortableContext);
  if (!sortable) throw new Error('RowGrip must be used within a SortableList');
  return sortable;
}
