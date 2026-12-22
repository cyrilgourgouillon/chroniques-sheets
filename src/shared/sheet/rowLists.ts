import type { TranslationKey } from '@/shared/i18n';
import { range } from '@/shared/utils/range';
import { fieldText } from './fieldText';
import {
  CLASS_FEATURES, INVENTORY, MAGIC_ITEMS, QUESTS, SPELLS, WEAPONS, type SheetList,
} from './sheetLists';
import { listRowCount, withRowAdded } from './model/sheetRows';
import type { TileId } from './tileLayout';
import type { SheetData } from './types';

export type RowListKey = 'armes' | 'capacites' | 'sorts' | 'inventaire' | 'liens_magiques' | 'quetes';

export interface RowList {
  key: RowListKey;
  list: SheetList;
  /** The block of the page that shows it. */
  section: TileId;
  /** Column holding the title of a row. Empty for the lists of a single field. */
  titleField: string;
  quantityField?: string;
  /** Columns worth showing even when the row has no name yet. */
  contentFields: readonly string[];
  /** How a player calls one of its rows, in either language. */
  names: readonly string[];
  addKey: TranslationKey;
  nameKey: TranslationKey;
  removeKey: TranslationKey;
}

/** Everything that comes in rows: the page, the editing panels and the search all read this registry. */
export const ROW_LISTS: Record<RowListKey, RowList> = {
  armes: {
    key: 'armes',
    list: WEAPONS,
    section: 'armes',
    titleField: 'nom',
    contentFields: ['degats_de', 'degats', 'notes', 'jets'],
    names: ['arme', 'armes', 'weapon', 'weapons'],
    addKey: 'addWeapon',
    nameKey: 'weaponName',
    removeKey: 'removeWeapon',
  },
  capacites: {
    key: 'capacites',
    list: CLASS_FEATURES,
    section: 'capacites',
    titleField: 'titre',
    contentFields: ['description', 'jets'],
    names: ['capacite', 'capacites', 'competence de classe', 'class feature', 'feature'],
    addKey: 'addFeature',
    nameKey: 'featureName',
    removeKey: 'removeFeature',
  },
  sorts: {
    key: 'sorts',
    list: SPELLS,
    section: 'sorts',
    titleField: 'nom',
    contentFields: ['notes', 'temps', 'portee', 'jets'],
    names: ['sort', 'sorts', 'spell', 'spells'],
    addKey: 'addSpell',
    nameKey: 'spellName',
    removeKey: 'removeSpell',
  },
  inventaire: {
    key: 'inventaire',
    list: INVENTORY,
    section: 'equipement',
    titleField: 'nom',
    quantityField: 'quantite',
    contentFields: ['jets'],
    names: ['equipement', 'equipment', 'objet', 'objets', 'inventaire', 'inventory', 'item', 'items'],
    addKey: 'addItem',
    nameKey: 'itemName',
    removeKey: 'removeItem',
  },
  liens_magiques: {
    key: 'liens_magiques',
    list: MAGIC_ITEMS,
    section: 'equipement',
    titleField: '',
    contentFields: [],
    names: ['objet lie', 'lien', 'lien magique', 'liens magiques', 'objet magique', 'objets magiques', 'magic item', 'magic items'],
    addKey: 'addMagicItem',
    nameKey: 'magicItemName',
    removeKey: 'removeItem',
  },
  quetes: {
    key: 'quetes',
    list: QUESTS,
    section: 'quetes',
    titleField: 'titre',
    contentFields: ['pnj', 'lieu', 'recompense', 'description', 'notes'],
    names: ['quete', 'quetes', 'quest', 'quests'],
    addKey: 'addQuest',
    nameKey: 'questName',
    removeKey: 'removeQuest',
  },
};

export const rowTitleField = (key: RowListKey, row: number) => ROW_LISTS[key].list.field(row, ROW_LISTS[key].titleField);

export interface NamedRow {
  row: number;
  /** Empty when the player has not named it yet. */
  title: string;
}

const isFilled = (value: unknown) => (Array.isArray(value) ? value.length > 0 : Boolean(fieldText(value).trim()));

/** The rows of a list that hold something, in order. Blank ones wait to be filled and stay out of sight. */
export function filledRows(data: SheetData, key: RowListKey): NamedRow[] {
  const { list, contentFields } = ROW_LISTS[key];
  return range(listRowCount(data, list))
    .map((row) => ({ row, title: fieldText(data[rowTitleField(key, row)]).trim() }))
    .filter(({ row, title }) => title || contentFields.some((column) => isFilled(data[list.field(row, column)])));
}

/**
 * A row ready to be filled, after the last one that holds something. A blank row already there is used
 * before the list grows.
 */
export function withNewRow(data: SheetData, key: RowListKey, title?: string, quantity?: number): { data: SheetData; row: number } {
  const { list, quantityField } = ROW_LISTS[key];
  const row = (filledRows(data, key).at(-1)?.row ?? -1) + 1;
  const next = row < listRowCount(data, list) ? { ...data } : withRowAdded(data, list);
  list.rowFields(row).forEach((field) => delete next[field]);
  if (title) next[rowTitleField(key, row)] = title;
  if (quantityField) next[list.field(row, quantityField)] = String(quantity ?? 1);
  return { data: next, row };
}
