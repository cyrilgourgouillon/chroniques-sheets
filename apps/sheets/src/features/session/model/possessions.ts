import { skillBonus, isFlagged } from '@/features/character/model';
import { weaponDamageRoll, weaponDetails } from '@/features/combat/model';
import { parseDiceExpression } from '@/features/dice/model';
import { isCantrip } from '@/features/magic/model';
import { SKILLS } from '@/shared/sheet/abilities';
import { readCompanions } from '@/shared/sheet/companions';
import { purseValue, readPurse } from '@/shared/sheet/currency';
import { fieldText } from '@/shared/sheet/fieldText';
import { inventoryQuantity, listRowCount } from '@/shared/sheet/model';
import {
  CLASS_FEATURES, INVENTORY, SPELLS, WEAPONS, type SheetList,
} from '@/shared/sheet/sheetLists';
import type { SheetData } from '@/shared/sheet/types';
import { range } from '@/shared/utils/range';

/** Fifty coins weigh half a kilo, whatever they are made of. */
const COIN_WEIGHT = 0.01;
/** The words on a page of a novel. */
const PAGE = 275;

const rowsOf = (data: SheetData, list: Pick<SheetList, 'key' | 'defaultRows'>, field: (row: number) => string) => range(listRowCount(data, list)).filter((row) => fieldText(data[field(row)]).trim() !== '');

/** What an expression gives, one time with another. */
export function averageOf(expression: string) {
  const parsed = parseDiceExpression(expression);
  return parsed && parsed.groups.reduce((sum, { count, sides }) => sum + (count * (sides + 1)) / 2, parsed.modifier);
}

/** The words of everything that was written in sentences. A single word is a name or a code. */
const wordsIn = (data: SheetData) => Object.values(data).reduce<number>((sum, value) => {
  const words = typeof value === 'string' ? value.trim().split(/\s+/) : [];
  return words.length > 1 ? sum + words.length : sum;
}, 0);

/** What a character carries, knows and has written, in figures. */
export function possessionsOf(data: SheetData) {
  const weapons = rowsOf(data, WEAPONS, (row) => WEAPONS.field(row, 'nom'));
  const best = weapons
    .map((row) => ({ label: weaponDetails(data, row).name, average: averageOf(weaponDamageRoll(data, row)?.expression ?? '') ?? 0 }))
    .reduce<{ label: string; average: number } | null>((most, one) => (one.average > (most?.average ?? 0) ? one : most), null);
  const spells = rowsOf(data, SPELLS, (row) => SPELLS.field(row, 'nom'));
  const skills = SKILLS.map((skill) => ({ labelKey: skill.labelKey, bonus: skillBonus(data, skill), isKnown: isFlagged(data, skill.key) }));
  const copper = purseValue(readPurse(data));
  const words = wordsIn(data);
  return {
    weapons: weapons.length,
    bestWeapon: best,
    spells: spells.length,
    cantrips: spells.filter((row) => isCantrip(data, row)).length,
    items: rowsOf(data, INVENTORY, (row) => INVENTORY.field(row, 'nom')).reduce((sum, row) => sum + Math.max(1, inventoryQuantity(data, row)), 0),
    features: rowsOf(data, CLASS_FEATURES, (row) => CLASS_FEATURES.field(row)).length,
    skills: { known: skills.filter(({ isKnown }) => isKnown).length, total: skills.length },
    bestSkill: skills.reduce((most, one) => (one.bonus > most.bonus ? one : most)),
    companions: readCompanions(data).length,
    copper,
    copperWeight: copper * COIN_WEIGHT,
    words,
    pages: words / PAGE,
  };
}
