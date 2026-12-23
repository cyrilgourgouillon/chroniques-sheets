import { currentRound, spendPart } from '@/features/character/model';
import { fieldText } from '@/shared/sheet/fieldText';
import { inventoryQuantity, withStockChanged } from '@/shared/sheet/model';
import { filledRows, type NamedRow } from '@/shared/sheet/rowLists';
import { WEAPONS } from '@/shared/sheet/sheetLists';
import type { SheetData } from '@/shared/sheet/types';
import { normalized } from '@/shared/utils/normalized';
import type { RollRequest } from '../../dice/model/index';

export const ammunitionField = (weapon: number) => WEAPONS.field(weapon, 'munition');

const isSame = (one: string, other: string) => normalized(one).trim() === normalized(other).trim();

/** What a weapon shoots, counted in the bag. It is known by its name: the rows of the bag move. */
export function ammunitionOf(data: SheetData, weapon: number) {
  const name = fieldText(data[ammunitionField(weapon)]).trim();
  if (!name) return null;
  const item = filledRows(data, 'inventaire').find(({ title }) => isSame(title, name));
  return { name: item?.title ?? name, item: item?.row ?? null, left: item ? inventoryQuantity(data, item.row) : 0 };
}

/** One less in the bag for each attack. */
export function spendAmmunition(data: SheetData, weapon: number, attacks = 1): SheetData {
  const ammunition = ammunitionOf(data, weapon);
  return ammunition && ammunition.item !== null && ammunition.left > 0 ? withStockChanged(data, ammunition.item, -Math.min(attacks, ammunition.left)) : data;
}

/** What an attack costs once thrown, when it shoots something or takes the action of a turn. */
export function afterAttack(data: SheetData, { weapon, repeat }: RollRequest) {
  if (weapon === undefined || (!ammunitionOf(data, weapon)?.left && currentRound(data) === null)) return undefined;
  return (current: SheetData) => spendPart(spendAmmunition(current, weapon, repeat), 'action');
}

const LOOKS_LIKE_AMMUNITION = /fleche|carreau|balle|bille|dard|aiguille|munition|arrow|bolt|bullet|needle|dart|ammo/;

/** What a weapon could shoot: the whole bag, the likely ones first. */
export const possibleAmmunition = (data: SheetData): NamedRow[] => {
  const items = filledRows(data, 'inventaire').filter(({ title }) => title);
  const isLikely = ({ title }: NamedRow) => LOOKS_LIKE_AMMUNITION.test(normalized(title));
  return [...items.filter(isLikely), ...items.filter((item) => !isLikely(item))];
};
