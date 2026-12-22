import { fieldInteger, fieldText } from '../fieldText';
import { INVENTORY } from '../sheetLists';
import type { SheetData } from '../types';

export const inventoryQuantity = (data: SheetData, row: number) => Math.max(0, fieldInteger(data[INVENTORY.field(row, 'quantite')]) || 0);

export const withStockChanged = (data: SheetData, row: number, change: number): SheetData => ({
  ...data,
  [INVENTORY.field(row, 'quantite')]: String(Math.max(0, inventoryQuantity(data, row) + change)),
});

/** Most of a bag has no place in a fight: an item joins the summary when it is checked, or as soon as it has dice. */
export function isItemInCombat(data: SheetData, row: number) {
  const choice = data[INVENTORY.field(row, 'combat')];
  if (choice !== undefined) return choice === 'true';
  const rolls = data[INVENTORY.field(row, 'jets')];
  return Array.isArray(rolls) && rolls.some((roll) => Boolean(fieldText(typeof roll === 'object' && roll ? roll.expression : roll).trim()));
}
