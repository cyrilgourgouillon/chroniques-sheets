import { useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { usePointerDrag } from '@/shared/hooks/usePointerDrag';
import {
  canPlaceTile, hideTile, placeTile, TILE_GROUPS, type TileGroup, type TileId, type TileLayout,
} from '@/shared/sheet/tileLayout';

export interface TileDrag {
  id: TileId;
  /** The layout if the block were dropped now. */
  preview: TileLayout;
  /** The part under the pointer cannot take the block. */
  refusedBy: TileGroup | null;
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
  layout: TileLayout;
  onDrop: (layout: TileLayout, moved: TileId) => void;
}

/**
 * Moves a block over the board, while the others make room for it.
 * The parts are found by their `data-zone`, the blocks by their `data-tile`.
 */
export function useTileDrag({ board, layout, onDrop }: TileDragOptions) {
  const [drag, setDrag] = useState<TileDrag | null>(null);

  const aim = (id: TileId, x: number, y: number): Pick<TileDrag, 'preview' | 'refusedBy'> => {
    const current = drag?.preview ?? layout;
    const zones = [...(board.current?.querySelectorAll<HTMLElement>('[data-zone]') ?? [])];
    const zone = zones.find((element) => isUnder(element, x, y));
    if (!zone) return { preview: current, refusedBy: null };
    const group = TILE_GROUPS.find((name) => name === zone.dataset.zone);
    if (!group) return { preview: hideTile(layout, id), refusedBy: null };
    if (!canPlaceTile(id, group)) return { preview: current, refusedBy: group };
    // Offsets ignore a slide in progress, which would make the blocks flicker between two places.
    const origin = zone.getBoundingClientRect().top + zone.clientTop;
    const index = [...zone.querySelectorAll<HTMLElement>('[data-tile]')]
      .filter((tile) => tile.dataset.tile !== id && origin + tile.offsetTop + tile.offsetHeight / 2 < y).length;
    return { preview: placeTile(current, id, group, index), refusedBy: null };
  };

  const hold = usePointerDrag({
    getScroller: () => board.current?.closest('.app-modal-content'),
    onDrag: ({
      id, holdX, holdY, width,
    }, x, y) => {
      const tile = id as TileId;
      setDrag({
        id: tile, ...aim(tile, x, y), x: x - holdX, y: y - holdY, width,
      });
    },
    onRelease: (keep) => {
      setDrag(null);
      if (keep && drag) onDrop(drag.preview, drag.id);
    },
  });

  /** A mouse holds a block anywhere. A finger needs the grip, or the window could no longer scroll. */
  const start = (id: TileId) => (event: ReactPointerEvent<HTMLElement>) => {
    const { target } = event;
    if (!(target instanceof Element) || target.closest('[data-control]')) return;
    if (event.pointerType !== 'mouse' && !target.closest('[data-grip]')) return;
    hold(id, event);
  };

  return { drag, start };
}
