import AddRowButton from '@/shared/ui/fields/AddRowButton';
import Panel from '@/shared/ui/common/SheetPanel';
import RemoveRowButton from '@/shared/ui/fields/RemoveRowButton';
import TextAreaField from '@/shared/ui/fields/TextAreaField';
import TextField from '@/shared/ui/fields/TextField';
import { INVENTORY, MAGIC_ITEMS } from '@/shared/sheet/sheetLists';
import { useListRows } from '@/shared/hooks/useListRows';
import { useSheet } from '@/shared/sheet/SheetContext';
import { listRowCount, withRowAdded } from '@/shared/sheet/model';
import { range } from '@/shared/utils/range';

import { t } from '@/shared/i18n';

export default function EquipmentPanel() {
  const { data, update, apply } = useSheet();
  const inventory = useListRows(INVENTORY);
  const magicItems = useListRows(MAGIC_ITEMS);

  const addInventoryItem = () => apply((current) => {
    const row = listRowCount(current, INVENTORY);
    return {
      ...withRowAdded(current, INVENTORY),
      [INVENTORY.field(row, 'quantite')]: '1',
    };
  });

  return (
    <Panel as="div" className="panel equipment-panel" id="equipement" title={t('inventoryEquipment')}>
      <div className="inventory-list" role="table" aria-label={t('inventory')}>
        <div className="inventory-row inventory-header" role="row">
          <span role="columnheader">{t('itemName')}</span>
          <span role="columnheader">{t('quantity')}</span>
          <span role="columnheader">{t('actions')}</span>
        </div>
        {range(inventory.rowCount).map((index) => {
          const quantity = Math.max(0, Number.parseInt(data[INVENTORY.field(index, 'quantite')], 10) || 0);
          const itemName = data[INVENTORY.field(index, 'nom')] || t('itemNumber', { row: index + 1 });
          return (
            <div className="inventory-row" role="row" key={index}>
              <div role="cell">
                <TextField
                  name={INVENTORY.field(index, 'nom')}
                  className="ef inventory-name"
                  placeholder={t('itemNumber', { row: index + 1 })}
                  aria-label={t('itemRowName', { row: index + 1 })}
                />
              </div>
              <output className="inventory-quantity" role="cell" aria-live="polite">
                {quantity}
              </output>
              <div className="inventory-actions" role="cell">
                <button
                  type="button"
                  className="inventory-quantity-button"
                  aria-label={t('decreaseQuantity', { name: itemName })}
                  disabled={quantity === 0}
                  onClick={() => update(INVENTORY.field(index, 'quantite'), String(quantity - 1))}
                >
                  −
                </button>
                <button
                  type="button"
                  className="inventory-quantity-button"
                  aria-label={t('increaseQuantity', { name: itemName })}
                  onClick={() => update(INVENTORY.field(index, 'quantite'), String(quantity + 1))}
                >
                  +
                </button>
                {inventory.removable && (
                  <RemoveRowButton
                    label={t('deleteItem', { name: itemName })}
                    confirm={!inventory.isRowEmpty(index)}
                    onClick={() => inventory.removeRow(index)}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
      <AddRowButton label={t('addItem')} onClick={addInventoryItem} />

      <div className="equipment-notes">
        <div className="meta-label">{t('additionalNotes')}</div>
        <TextAreaField name="equipement" className="ef tall" placeholder={t('itemDetailsPlaceholder')} />
      </div>

      <div className="magic-items">
        <div className="meta-label">{t('magicItemLinks')}</div>
        {range(magicItems.rowCount).map((index) => (
          <div className="magic-item-row" key={index}>
            <TextField name={MAGIC_ITEMS.field(index)} placeholder={t('linkNumber', { row: index + 1 })} />
            {magicItems.removable && (
              <RemoveRowButton
                label={t('deleteLink', { row: index + 1 })}
                confirm={!magicItems.isRowEmpty(index)}
                onClick={() => magicItems.removeRow(index)}
              />
            )}
          </div>
        ))}
        <AddRowButton label={t('addMagicItemLink')} onClick={magicItems.addRow} />
      </div>
    </Panel>
  );
}
