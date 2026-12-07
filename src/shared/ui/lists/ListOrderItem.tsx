import ListItem from '@/shared/ui/lists/ListItem';

import { t } from '@/shared/i18n';

interface ListOrderItemProps {
  title: string;
  position: number;
  rowCount: number;
  onMove: (position: number, direction: number) => void;
}

export default function ListOrderItem({
  title, position, rowCount, onMove,
}: ListOrderItemProps) {
  return (
    <ListItem className="list-ordering-item" contentClassName="list-order-content">
      <span className="list-order-title">{title || t('untitled')}</span>
      <div className="list-order-actions">
        <button
          type="button"
          className="list-order-move"
          disabled={position === 0}
          aria-label={t('moveItemUp', { name: title || t('unnamedItem') })}
          onClick={() => onMove(position, -1)}
        >
          <span aria-hidden="true">↑</span>
        </button>
        <button
          type="button"
          className="list-order-move"
          disabled={position === rowCount - 1}
          aria-label={t('moveItemDown', { name: title || t('unnamedItem') })}
          onClick={() => onMove(position, 1)}
        >
          <span aria-hidden="true">↓</span>
        </button>
      </div>
    </ListItem>
  );
}
