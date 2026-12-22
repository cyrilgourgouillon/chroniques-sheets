import type { KeyboardEvent, PointerEventHandler } from 'react';
import { t, type TranslationKey } from '@/shared/i18n';
import { sectionLabelKey } from '@/shared/sheet/sections';
import {
  nudgeTile, type TileDirection, type TileId, type TileLayout,
} from '@/shared/sheet/tileLayout';
import Icon from '@/shared/ui/common/Icon';

const ARROWS: Record<string, TileDirection | undefined> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
};
const STEPS: readonly { direction: TileDirection; arrow: string; labelKey: TranslationKey }[] = [
  { direction: 'left', arrow: '←', labelKey: 'movePanelLeft' },
  { direction: 'up', arrow: '↑', labelKey: 'movePanelUp' },
  { direction: 'down', arrow: '↓', labelKey: 'movePanelDown' },
  { direction: 'right', arrow: '→', labelKey: 'movePanelRight' },
];

interface LayoutTileProps {
  id: TileId;
  layout: TileLayout;
  shown: boolean;
  selected: boolean;
  dragged: boolean;
  onSelect: () => void;
  onNudge: (direction: TileDirection, from: 'grip' | TileDirection) => void;
  onToggle: () => void;
  onPointerDown: PointerEventHandler<HTMLElement>;
}

/** One block of the board. Held to be dragged, or chosen to be moved step by step. */
export default function LayoutTile({
  id, layout, shown, selected, dragged, onSelect, onNudge, onToggle, onPointerDown,
}: LayoutTileProps) {
  const panel = t(sectionLabelKey(id));
  if (id === 'header') {
    return (
      <li className="layout-tile layout-tile--fixed" data-tile={id} data-glide={id}>
        <Icon name={id} />
        <span className="layout-tile-name">{panel}</span>
        <small>{t('alwaysAtTheTop')}</small>
      </li>
    );
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const direction = ARROWS[event.key];
    if (direction && shown) {
      event.preventDefault();
      onNudge(direction, 'grip');
    } else if (event.key === 'Delete' && shown) {
      event.preventDefault();
      onToggle();
    }
  };
  return (
    <li className="layout-tile" data-tile={id} data-glide={id} data-selected={selected || undefined} data-dragged={dragged || undefined} onPointerDown={onPointerDown}>
      <button type="button" className="layout-grip" data-grip aria-label={t('movePanel', { panel })} aria-describedby="layout-keyboard-hint" onKeyDown={onKeyDown}>
        <Icon name="grip" />
      </button>
      <button type="button" className="layout-tile-name" aria-expanded={shown ? selected : undefined} onClick={shown ? onSelect : onToggle}>
        <Icon name={id} />
        {panel}
      </button>
      <button type="button" className="layout-toggle" data-control aria-label={t(shown ? 'hidePanel' : 'showPanel', { panel })} title={t(shown ? 'hidePanel' : 'showPanel', { panel })} onClick={onToggle}>
        <Icon name={shown ? 'eye' : 'hide'} />
      </button>
      {shown && selected && (
        <span className="layout-steps" role="group" aria-label={t('movePanel', { panel })} data-control>
          {STEPS.map(({ direction, arrow, labelKey }) => (
            <button
              key={direction}
              type="button"
              data-step={direction}
              aria-label={t(labelKey, { panel })}
              disabled={nudgeTile(layout, id, direction) === layout}
              onClick={() => onNudge(direction, direction)}
            >
              {arrow}
            </button>
          ))}
        </span>
      )}
    </li>
  );
}
