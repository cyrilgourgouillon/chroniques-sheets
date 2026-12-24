import { createContext, useContext } from 'react';
import type { RowListKey } from './rowLists';

/** What a panel can be opened on. Each one deals with a single subject. */
export type EditTarget =
  | { kind: 'row'; list: RowListKey; row: number }
  | { kind: 'order'; list: RowListKey }
  | { kind: 'ability'; ability: string }
  | {
    kind: 'identity' | 'portrait' | 'hitPoints' | 'defense' | 'skills' | 'casting' | 'slots' | 'coins' | 'bagNotes' | 'story' | 'notes'
      | 'proficiencies' | 'shortRest' | 'longRest' | 'cat' | 'states' | 'levelUp' | 'levelGained';
  };

export interface Editing {
  edit: (target: EditTarget) => void;
  /** Opens the panel of a new row, its name already filled when it is known. */
  add: (list: RowListKey, title?: string, quantity?: number) => void;
  /** The window where the friends of the character sit. */
  openCompanions: () => void;
}

export const EditingContext = createContext<Editing | null>(null);

export function useEditing() {
  const editing = useContext(EditingContext);
  if (!editing) throw new Error('useEditing must be used within the sheet page');
  return editing;
}
