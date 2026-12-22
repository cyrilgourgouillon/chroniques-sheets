import { t } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { inventoryQuantity, withStockChanged } from '@/shared/sheet/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import { INVENTORY } from '@/shared/sheet/sheetLists';

/** How many are left, and what takes or gives one back. Looks like the uses of a class feature. */
export default function StockCounter({ row }: { row: number }) {
  const { data, apply } = useSheet();
  const quantity = inventoryQuantity(data, row);
  const name = fieldText(data[INVENTORY.field(row, 'nom')]).trim();
  const decrease = t('decreaseQuantity', { name });
  const increase = t('increaseQuantity', { name });
  return (
    <div className="class-feature-counter class-feature-counter--compact" role="group" aria-label={t('stockOf', { name })}>
      <span className={`class-feature-count${quantity === 0 ? ' class-feature-depleted' : ''}`} aria-live="polite">{`× ${quantity}`}</span>
      <div className="class-feature-counter-actions">
        <button
          className="sheet-button class-feature-spend"
          type="button"
          disabled={quantity === 0}
          aria-label={decrease}
          title={decrease}
          onClick={() => apply((current) => withStockChanged(current, row, -1))}
        >
          −
        </button>
        <button className="sheet-button" type="button" aria-label={increase} title={increase} onClick={() => apply((current) => withStockChanged(current, row, 1))}>+</button>
      </div>
    </div>
  );
}
