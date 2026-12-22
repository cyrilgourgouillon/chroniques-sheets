import { readyRollExpressions, type RollExpression } from '../../dice/model/index';
import { isCantrip, spellSlotRows } from '../../magic/model/index';
import { fieldText } from '../../../shared/sheet/fieldText';
import {
  CLASS_FEATURES, INVENTORY, SPELLS, WEAPONS,
} from '../../../shared/sheet/sheetLists';
import { classFeatureRecovery, CLASS_FEATURE_RESTS } from '../../../shared/sheet/model/classFeatureUsage';
import { isItemInCombat } from '../../../shared/sheet/model/inventory';
import { listRowCount } from '../../../shared/sheet/model/sheetRows';
import type { SheetList } from '../../../shared/sheet/sheetLists';
import type { SheetData } from '../../../shared/sheet/types';
import { range } from '../../../shared/utils/range';
import { weaponAttackBonus, weaponDamageRoll, weaponDetails } from './weaponMath';

/** What a weapon, a feature and a spell have in common on the combat summary. */
export interface CombatEntry {
  row: number;
  // Quoted: with the Babel parser a bare `name` key trips no-restricted-globals.
  'name': string;
  nameField: string;
  /** Markdown. */
  description: string;
  rolls: RollExpression[];
}

const text = (value: unknown) => fieldText(value).trim();
/** Keeps the original indentation, which can be significant in Markdown. */
const markdown = (value: unknown) => (typeof value === 'string' && value.trim() ? value : text(value));

/** The rows of a list checked for the summary, or every named one. Without a choice, a named row is in. */
function readEntries(data: SheetData, list: SheetList, columns: { name?: string; description?: string }, everything = false): CombatEntry[] {
  return range(listRowCount(data, list)).flatMap((row) => {
    const nameField = columns.name ? list.field(row, columns.name) : list.field(row, 'titre');
    const name = text(data[nameField]);
    const choice = data[list.field(row, 'combat')];
    if (!name || (!everything && choice !== undefined && choice !== 'true')) return [];
    return [{
      row,
      name,
      nameField,
      description: columns.description ? markdown(data[list.field(row, columns.description)]) : '',
      rolls: readyRollExpressions(data, list.field(row, 'jets')),
    }];
  });
}

export const combatWeapons = (data: SheetData) => readEntries(data, WEAPONS, { name: 'nom', description: 'notes' }).map((entry) => ({
  ...entry,
  attackBonus: weaponAttackBonus(data, entry.row),
  damage: weaponDamageRoll(data, entry.row)?.expression ?? null,
  damageType: weaponDetails(data, entry.row).damageType,
}));

/** The rests that give uses back. A full recovery on a short rest makes the long one implicit. */
function featureRecovery(data: SheetData, row: number) {
  const rests = CLASS_FEATURE_RESTS.flatMap(({ rest, labelKey }) => {
    const rule = classFeatureRecovery(data, row, rest);
    return rule.mode === 'none' ? [] : [{ labelKey, amount: rule.mode === 'partial' ? rule.amount : null }];
  });
  return rests[0]?.amount === null ? rests.slice(0, 1) : rests;
}

export const combatFeatures = (data: SheetData, everything = false) => readEntries(data, CLASS_FEATURES, { description: 'description' }, everything).map((entry) => ({
  ...entry,
  innate: data[CLASS_FEATURES.field(entry.row, 'innee')] === 'true',
  recovery: featureRecovery(data, entry.row),
}));

export const combatItems = (data: SheetData) => readEntries(data, INVENTORY, { name: 'nom' }).filter(({ row }) => isItemInCombat(data, row));

const spellLevel = (data: SheetData, row: number) => {
  if (isCantrip(data, row)) return 0;
  const level = Number(text(data[SPELLS.field(row, 'niveau')]) || NaN);
  return Number.isInteger(level) && level > 0 ? level : null;
};

export const combatSpells = (data: SheetData, everything = false) => readEntries(data, SPELLS, { name: 'nom', description: 'notes' }, everything).map((entry) => ({
  ...entry,
  /** 0 for a cantrip, null when the sheet does not say. */
  level: spellLevel(data, entry.row),
  time: text(data[SPELLS.field(entry.row, 'temps')]),
  range: text(data[SPELLS.field(entry.row, 'portee')]),
  concentration: data[SPELLS.field(entry.row, 'concentration')] === 'true',
  ritual: data[SPELLS.field(entry.row, 'rituel')] === 'true',
}));

export type CombatWeapon = ReturnType<typeof combatWeapons>[number];
export type CombatFeature = ReturnType<typeof combatFeatures>[number];
export type CombatSpell = ReturnType<typeof combatSpells>[number];
export type SpellSlots = ReturnType<typeof spellSlotRows>[number];

/** Spells next to the slots that cast them, cantrips first. A level is listed as soon as it has either. */
export function groupSpellsByLevel(spells: CombatSpell[], slots: SpellSlots[]) {
  const levels = new Set([...spells.map(({ level }) => level), ...slots.map((slot) => slot.spellLevel)]);
  return [...levels]
    .sort((left, right) => (left ?? Infinity) - (right ?? Infinity))
    .map((level) => ({
      level,
      slots: slots.find((slot) => slot.spellLevel === level) ?? null,
      spells: spells.filter((spell) => spell.level === level),
    }));
}

const SPELLCASTING_FIELDS = ['caracteristique_incantation', 'modificateur_incantation', 'dd_sauvegarde', 'bonus_attaque_sort'];

/** Every sheet has default slots: only what the player entered tells that the character casts spells. */
export const castsSpells = (data: SheetData) => range(listRowCount(data, SPELLS)).some((row) => Boolean(text(data[SPELLS.field(row, 'nom')])))
  || SPELLCASTING_FIELDS.some((field) => Boolean(text(data[field])))
  || Object.entries(data).some(([field, value]) => (/^emplacement_sort_\d+_\d+$/.test(field) && value === 'true')
    || (/^emplacements_sorts_niveau_\d+$/.test(field) && Boolean(text(value))));
