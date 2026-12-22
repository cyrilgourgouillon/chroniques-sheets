import { useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { usePointerDrag } from '@/shared/hooks/usePointerDrag';
import {
  COLUMN_SIDES, hideBlock, placeBlock, type ColumnBlock, type PageColumns,
} from './model/pageColumns';

export interface TileDrag {
  id: ColumnBlock;
  /** The page if the block were dropped now. */
  preview: PageColumns;
  x: number;
  y: number;
  width: number;
}

const isUnder = (element: Element, x: number, y: number) => {
  const place = element.getBoundingClientRect();
  return x >= place.left && x <= place.right && y >= place.top && y <= place.bottom;
};

interface TileDragOptions {
  board: RefObject<HTMLElement | null>;
  columns: PageColumns;
  onDrop: (columns: PageColumns, moved: ColumnBlock) => void;
}

/**
 * Moves a block over the board, while the others make room for it.
 * The columns are found by their `data-zone`, the blocks by their `data-tile`.
 */
export function useTileDrag({ board, columns, onDrop }: TileDragOptions) {
  const [drag, setDrag] = useState<TileDrag | null>(null);

  const aim = (id: ColumnBlock, x: number, y: number): PageColumns => {
    const current = drag?.preview ?? columns;
    const zones = [...(board.current?.querySelectorAll<HTMLElement>('[data-zone]') ?? [])];
    const zone = zones.find((element) => isUnder(element, x, y));
    if (!zone) return current;
    const side = COLUMN_SIDES.find((name) => name === zone.dataset.zone);
    if (!side) return hideBlock(current, id);
    // Offsets ignore a slide in progress, which would make the blocks flicker between two places.
    const origin = zone.getBoundingClientRect().top + zone.clientTop;
    const index = [...zone.querySelectorAll<HTMLElement>('[data-tile]')]
      .filter((tile) => tile.dataset.tile !== id && origin + tile.offsetTop + tile.offsetHeight / 2 < y).length;
    return placeBlock(current, id, side, index);
  };

  const hold = usePointerDrag({
    getScroller: () => board.current?.closest('.app-modal-body'),
    onDrag: ({
      id, holdX, holdY, width,
    }, x, y) => {
      const block = id as ColumnBlock;
      setDrag({
        id: block, preview: aim(block, x, y), x: x - holdX, y: y - holdY, width,
      });
    },
    onRelease: (keep) => {
      setDrag(null);
      if (keep && drag) onDrop(drag.preview, drag.id);
    },
  });

  /** A mouse holds a block anywhere. A finger needs the grip, or the window could no longer scroll. */
  const start = (id: ColumnBlock) => (event: ReactPointerEvent<HTMLElement>) => {
    const { target } = event;
    if (!(target instanceof Element) || target.closest('[data-control]')) return;
    if (event.pointerType !== 'mouse' && !target.closest('[data-grip]')) return;
    hold(id, event);
  };

  return { drag, start };
}
