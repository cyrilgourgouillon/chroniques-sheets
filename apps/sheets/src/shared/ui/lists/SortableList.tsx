import {
  useRef, useState, type CSSProperties, type KeyboardEvent,
} from 'react';
import { useGlide } from '@/shared/hooks/useGlide';
import { usePointerDrag } from '@/shared/hooks/usePointerDrag';
import { t } from '@/shared/i18n';
import { listRowCount, orderAfterMove, withRowsReordered } from '@/shared/sheet/model';
import type { NamedRow } from '@/shared/sheet/rowLists';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { SheetList } from '@/shared/sheet/sheetLists';
import Icon from '@/shared/ui/common/Icon';

interface RowDrag {
  row: number;
  order: number[];
  x: number;
  y: number;
  width: number;
}

const STEPS: Record<string, ((position: number, last: number) => number) | undefined> = {
  ArrowUp: (position) => position - 1,
  ArrowDown: (position) => position + 1,
  Home: () => 0,
  End: (_, last) => last,
};

/** The names of a list, dragged by their grip, moved by its arrow keys or by their two buttons. */
export default function SortableList({ list, rows }: { list: SheetList; rows: readonly NamedRow[] }) {
  const { data, apply } = useSheet();
  const [drag, setDrag] = useState<RowDrag | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const container = useRef<HTMLOListElement>(null);
  const shown = rows.map(({ row }) => row);
  const order = drag?.order ?? shown;
  const nameOf = (row: number) => rows.find((item) => item.row === row)?.title || t('untitled');
  useGlide(container, order.join());

  const place = (row: number, position: number) => {
    if (position < 0 || position >= shown.length || position === shown.indexOf(row)) return;
    const next = orderAfterMove(listRowCount(data, list), shown, row, position);
    apply((current) => withRowsReordered(current, list, next));
    setAnnouncement(t('rowMoved', { name: nameOf(row), position: position + 1, count: shown.length }));
    // The rows keep their elements and exchange what they hold: the focus follows the name.
    container.current?.querySelectorAll<HTMLElement>('[data-row-grip]')[position]?.focus();
  };

  const hold = usePointerDrag({
    getScroller: () => container.current?.closest('.drawer-body'),
    onDrag: ({
      id, holdX, holdY, width,
    }, x, y) => {
      const row = Number(id);
      const others = shown.filter((other) => other !== row);
      const element = container.current;
      const origin = element?.getBoundingClientRect().top ?? 0;
      const above = [...element?.children ?? []].filter((item) => (
        item instanceof HTMLElement && item.dataset.row !== id && origin + item.offsetTop + item.offsetHeight / 2 < y)).length;
      others.splice(above, 0, row);
      setDrag({
        row, order: others, x: x - holdX, y: y - holdY, width,
      });
    },
    onRelease: (keep) => {
      setDrag(null);
      if (keep && drag) place(drag.row, drag.order.indexOf(drag.row));
    },
  });

  const onGripKey = (row: number) => (event: KeyboardEvent) => {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    place(row, step(shown.indexOf(row), shown.length - 1));
  };

  return (
    <div className="sortable" data-sorting={drag ? true : undefined}>
      <ol ref={container}>
        {order.map((row) => {
          const position = shown.indexOf(row);
          const name = nameOf(row);
          return (
            <li key={row} data-row={row} data-glide={row} data-held={drag?.row === row || undefined}>
              <button
                type="button"
                data-row-grip={row}
                aria-label={t('moveRow', { name })}
                title={t('moveRowHint')}
                onPointerDown={(event) => hold(String(row), event, event.currentTarget.closest('li') ?? event.currentTarget)}
                onKeyDown={onGripKey(row)}
              >
                <Icon name="grip" />
              </button>
              <span>{name}</span>
              <button type="button" className="step" aria-label={t('moveUpNamed', { name })} disabled={position === 0} onClick={() => place(row, position - 1)}>↑</button>
              <button type="button" className="step" aria-label={t('moveDownNamed', { name })} disabled={position === shown.length - 1} onClick={() => place(row, position + 1)}>↓</button>
            </li>
          );
        })}
      </ol>
      {drag && (
        <div className="sortable-ghost" style={{ width: drag.width, translate: `${drag.x}px ${drag.y}px` } as CSSProperties} aria-hidden="true">
          <Icon name="grip" />
          <span>{nameOf(drag.row)}</span>
        </div>
      )}
      <p aria-live="polite" className="visually-hidden">{announcement}</p>
    </div>
  );
}
