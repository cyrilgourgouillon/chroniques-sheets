import {
  useCallback, useMemo, useRef, useState,
} from 'react';
import type { DrawerSide } from '@/features/editing';
import type { EditTarget, Editing } from '@/shared/sheet/editing';
import { rowTitleField, withNewRow, type RowListKey } from '@/shared/sheet/rowLists';
import type { SheetData } from '@/shared/sheet/types';

interface OpenPanel {
  target: EditTarget;
  /** The panels it was reached from, the closest last. */
  trail: EditTarget[];
  /** The panel just left to come back here. */
  backFrom?: EditTarget;
  side: DrawerSide;
  isNew: boolean;
  /** The sheet as it was when the panel opened: cancelling goes back to it. */
  before: SheetData;
}

/** The panel opens on the other side of the row it changes, which stays in sight and follows the typing. */
function sideFor(target: EditTarget): DrawerSide {
  if (target.kind !== 'row') return 'right';
  const row = [...document.querySelectorAll(`[data-field="${rowTitleField(target.list, target.row)}"]`)].find((element) => element.getClientRects().length);
  return row && row.getBoundingClientRect().left > window.innerWidth / 2 ? 'left' : 'right';
}

interface EditPanelOptions {
  getDraft: () => SheetData;
  apply: (transform: (current: SheetData) => SheetData) => void;
  onOpen: () => void;
  onItemAdded: (title: string) => void;
  onOpenCompanions: () => void;
}

export function useEditPanel(options: EditPanelOptions) {
  const [panel, setPanel] = useState<OpenPanel | null>(null);
  const latest = useRef(options);
  latest.current = options;

  const editing = useMemo<Editing>(() => {
    const open = (target: EditTarget, isNew: boolean, before: SheetData) => {
      latest.current.onOpen();
      setPanel({
        target, trail: [], isNew, before, side: isNew ? 'right' : sideFor(target),
      });
    };
    return {
      edit: (target) => open(target, false, latest.current.getDraft()),
      add: (list, title, quantity) => {
        const before = latest.current.getDraft();
        const { data, row } = withNewRow(before, list, title, quantity);
        latest.current.apply(() => data);
        // Loot is complete with its name: nothing more to ask.
        if (list === 'inventaire' && title) latest.current.onItemAdded(title);
        else open({ kind: 'row', list, row }, true, before);
      },
      openCompanions: () => latest.current.onOpenCompanions(),
    };
  }, []);

  const close = useCallback(() => setPanel(null), []);
  return {
    panel,
    editing,
    close,
    goTo: useCallback((target: EditTarget) => setPanel((current) => {
      if (!current) return null;
      // A level once taken stays: giving up what comes next must not take it back.
      const hasGrown = target.kind === 'levelGained';
      // The six abilities share a panel: going from one to the next leads nowhere else.
      const isSamePlace = target.kind === current.target.kind || hasGrown;
      return {
        ...current,
        target,
        trail: isSamePlace ? current.trail : [...current.trail, current.target],
        backFrom: undefined,
        isNew: false,
        before: hasGrown ? latest.current.getDraft() : current.before,
      };
    }), []),
    /** Opens a new row from a panel, which waits for it. */
    addRow: useCallback((list: RowListKey) => {
      const before = latest.current.getDraft();
      const { data, row } = withNewRow(before, list);
      latest.current.apply(() => data);
      setPanel((current) => current && {
        ...current, target: { kind: 'row', list, row }, trail: [...current.trail, current.target], backFrom: undefined, isNew: true, before,
      });
    }, []),
    goBack: useCallback(() => setPanel((current) => {
      const target = current?.trail.at(-1);
      return current && target ? {
        ...current, target, trail: current.trail.slice(0, -1), backFrom: current.target, isNew: false,
      } : current;
    }), []),
    cancel: useCallback(() => {
      if (panel && latest.current.getDraft() !== panel.before) latest.current.apply(() => panel.before);
      close();
    }, [panel, close]),
  };
}
