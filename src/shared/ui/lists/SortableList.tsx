import {
  useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode,
} from 'react';
import { useGlide } from '@/shared/hooks/useGlide';
import { usePointerDrag } from '@/shared/hooks/usePointerDrag';
import { t } from '@/shared/i18n';
import { listRowCount, orderAfterMove, withRowsReordered } from '@/shared/sheet/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { SheetList } from '@/shared/sheet/sheetLists';
import Icon from '@/shared/ui/common/Icon';
import { scrollBehavior } from '@/shared/utils/scrollTo';
import { SortableContext, type RowMove } from './SortableContext';

interface RowDrag {
  row: number;
  order: number[];
  x: number;
  y: number;
  width: number;
  /** Room left above the titles, so that the held one stays under the pointer when the rows shrink. */
  offset: number | null;
  height: number;
}

interface SortableListProps {
  list: SheetList;
  rows: readonly number[];
  titleOf: (row: number) => string;
  className: string;
  as?: 'ul' | 'div';
  children: (row: number) => ReactNode;
}

const rowOf = (grip: Element | null | undefined) => grip?.closest<HTMLElement>('[data-sortable-row]');

/**
 * A list whose rows are moved by their grip. While one moves, each row shrinks to its title:
 * an unfolded weapon is taller than a phone, its name is not.
 */
export default function SortableList({
  list, rows, titleOf, className, as: List = 'ul', children,
}: SortableListProps) {
  const { data, apply } = useSheet();
  const [drag, setDrag] = useState<RowDrag | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const container = useRef<HTMLDivElement>(null);
  const titles = useRef<HTMLOListElement>(null);
  /** The row to find again once the list has its new order. */
  const settled = useRef<number | null>(null);
  const nameOf = (row: number) => titleOf(row).trim() || t('untitled');
  useGlide(titles, drag ? drag.order.join() : '');

  const place = (row: number, position: number) => {
    const order = orderAfterMove(listRowCount(data, list), rows, row, position);
    if (order.every((source, index) => source === index)) return;
    settled.current = order.indexOf(row);
    apply((current) => withRowsReordered(current, list, order));
    setAnnouncement(t('rowMoved', { name: nameOf(row), position: position + 1, count: rows.length }));
  };

  const hold = usePointerDrag({
    onDrag: ({
      id, holdX, holdY, width,
    }, x, y) => {
      const row = Number(id);
      setDrag((current) => {
        const at = { x: x - Math.min(holdX, 24), y: y - Math.min(holdY, 20) };
        if (!current) {
          return {
            row, order: [...rows], ...at, width, offset: null, height: container.current?.offsetHeight ?? 0,
          };
        }
        const element = titles.current;
        if (!element || current.offset === null) return { ...current, ...at };
        const others = current.order.filter((other) => other !== row);
        const origin = element.getBoundingClientRect().top;
        const above = [...element.children].filter((item) => (
          item instanceof HTMLElement && item.dataset.glide !== String(row) && origin + item.offsetTop + item.offsetHeight / 2 < y)).length;
        others.splice(above, 0, row);
        return { ...current, ...at, order: others };
      });
    },
    onRelease: (keep) => {
      setDrag(null);
      if (keep && drag) place(drag.row, drag.order.indexOf(drag.row));
    },
  });

  // Measured once the titles have replaced the rows, before anything is painted.
  useLayoutEffect(() => {
    if (!drag || drag.offset !== null) return;
    const held = titles.current?.querySelector<HTMLElement>(`[data-glide="${drag.row}"]`);
    if (held) setDrag({ ...drag, offset: Math.max(0, drag.y - held.getBoundingClientRect().top) });
  }, [drag]);

  useEffect(() => {
    if (settled.current === null) return;
    const grip = container.current?.querySelector<HTMLElement>(`[data-row-grip="${settled.current}"]`);
    settled.current = null;
    const element = rowOf(grip);
    grip?.focus({ preventScroll: true });
    element?.scrollIntoView({ behavior: 'instant', block: 'nearest' });
    if (scrollBehavior() === 'smooth') element?.animate([{ outline: '3px solid var(--red)' }, { outline: '3px solid transparent' }], { duration: 900, easing: 'ease-out' });
  }, [data]);

  const move = (row: number, to: RowMove) => {
    const position = rows.indexOf(row);
    const targets: Record<RowMove, number> = {
      first: 0, up: position - 1, down: position + 1, last: rows.length - 1,
    };
    const target = targets[to];
    if (target >= 0 && target < rows.length && target !== position) place(row, target);
  };
  const context = useMemo(() => ({
    rows,
    titleOf: nameOf,
    move,
    hold: (row: number, event: React.PointerEvent<HTMLElement>) => hold(String(row), event, rowOf(event.currentTarget) ?? event.currentTarget),
  // The callbacks read the current render on purpose.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [rows, data]);

  return (
    <SortableContext.Provider value={context}>
      <div className="sortable" ref={container} data-sorting={drag ? true : undefined} style={drag ? { minHeight: drag.height } : undefined}>
        <List className={className} hidden={drag !== null}>{rows.map(children)}</List>
        {drag && (
          <>
            <ol className="sortable-titles" ref={titles} style={{ paddingTop: drag.offset ?? 0 }}>
              {drag.order.map((row) => (
                <li key={row} data-glide={row} data-held={row === drag.row || undefined}>
                  <Icon name="grip" />
                  <span>{nameOf(row)}</span>
                </li>
              ))}
            </ol>
            <div className="sortable-ghost" style={{ width: drag.width, translate: `${drag.x}px ${drag.y}px` }} aria-hidden="true">
              <Icon name="grip" />
              <span>{nameOf(drag.row)}</span>
            </div>
          </>
        )}
        <p aria-live="polite" className="sortable-announcement">{announcement}</p>
      </div>
    </SortableContext.Provider>
  );
}
