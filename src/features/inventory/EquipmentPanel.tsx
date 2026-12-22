import { Fragment, useState } from 'react';
import CombatIncludeToggle from '@/features/combat/CombatIncludeToggle';
import { DieIcon, RollExpressionFields } from '@/features/dice';
import { fieldText } from '@/shared/sheet/fieldText';
import AddRowButton from '@/shared/ui/fields/AddRowButton';
import Panel from '@/shared/ui/common/SheetPanel';
import RemoveRowButton from '@/shared/ui/fields/RemoveRowButton';
import TextAreaField from '@/shared/ui/fields/TextAreaField';
import TextField from '@/shared/ui/fields/TextField';
import { INVENTORY, MAGIC_ITEMS } from '@/shared/sheet/sheetLists';
import { useListRows } from '@/shared/hooks/useListRows';
import { useSheet } from '@/shared/sheet/SheetContext';
import {
  inventoryQuantity, isItemInCombat, listRowCount, withRowAdded, withStockChanged,
} from '@/shared/sheet/model';
import RowGrip from '@/shared/ui/lists/RowGrip';
import SortableList from '@/shared/ui/lists/SortableList';
import { range } from '@/shared/utils/range';

import { t } from '@/shared/i18n';

export default function EquipmentPanel() {
  const { data, apply } = useSheet();
  const [openOptions, setOpenOptions] = useState<number | null>(null);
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
        <SortableList list={INVENTORY} rows={range(inventory.rowCount)} titleOf={(row) => fieldText(data[INVENTORY.field(row, 'nom')])} className="inventory-rows" as="div">
          {(index) => {
            const quantity = inventoryQuantity(data, index);
            const optionsOpen = openOptions === index;
            const optionsId = `inventory-options-${index}`;
            const itemName = fieldText(data[INVENTORY.field(index, 'nom')]) || t('itemNumber', { row: index + 1 });
            return (
              <Fragment key={index}>
                <div className="inventory-row" role="row" data-sortable-row>
                  <div role="cell" className="inventory-item">
                    <RowGrip row={index} />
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
                      onClick={() => apply((current) => withStockChanged(current, index, -1))}
                    >
                      −
                    </button>
                    <button
                      type="button"
                      className="inventory-quantity-button"
                      aria-label={t('increaseQuantity', { name: itemName })}
                      onClick={() => apply((current) => withStockChanged(current, index, 1))}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      className="inventory-quantity-button inventory-options-toggle"
                      aria-label={t('itemOptions', { name: itemName })}
                      title={t('itemOptions', { name: itemName })}
                      aria-expanded={optionsOpen}
                      aria-controls={optionsOpen ? optionsId : undefined}
                      data-in-combat={isItemInCombat(data, index) || undefined}
                      onClick={() => setOpenOptions(optionsOpen ? null : index)}
                    >
                      <DieIcon />
                    </button>
                    {inventory.removable && (
                    <RemoveRowButton
                      label={t('deleteItem', { name: itemName })}
                      confirm={!inventory.isRowEmpty(index)}
                      onClick={() => { setOpenOptions(null); inventory.removeRow(index); }}
                    />
                    )}
                  </div>
                </div>
                {optionsOpen && (
                <div className="inventory-options" id={optionsId} role="row">
                  <div role="cell">
                    <CombatIncludeToggle
                      name={INVENTORY.field(index, 'combat')}
                      defaultField={INVENTORY.field(index, 'jets')}
                      ariaLabel={t('includeItem', { name: itemName })}
                    />
                    <RollExpressionFields field={INVENTORY.field(index, 'jets')} name={itemName} />
                  </div>
                </div>
                )}
              </Fragment>
            );
          }}
        </SortableList>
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
