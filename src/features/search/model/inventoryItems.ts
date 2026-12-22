import { fieldText } from '@/shared/sheet/fieldText';
import { inventoryQuantity, listRowCount } from '@/shared/sheet/model';
import { INVENTORY } from '@/shared/sheet/sheetLists';
import type { SheetData } from '@/shared/sheet/types';
import { range } from '@/shared/utils/range';

/** Every named row of the bag, with its stock (empty stock included). */
export const inventoryItems = (data: SheetData) => range(listRowCount(data, INVENTORY))
  .map((row) => ({ row, itemName: fieldText(data[INVENTORY.field(row, 'nom')]).trim(), quantity: inventoryQuantity(data, row) }))
  .filter(({ itemName }) => itemName);
