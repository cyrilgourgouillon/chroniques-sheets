import {
  CLASS_FEATURES, INVENTORY, MAGIC_ITEMS, QUESTS, SPELLS, WEAPONS,
} from '@/shared/sheet/sheetLists';

import type { TranslationKey } from '@/shared/i18n';
import type { TileId } from '@/shared/sheet/tileLayout';

type List = typeof WEAPONS | typeof CLASS_FEATURES | typeof SPELLS | typeof INVENTORY
  | typeof MAGIC_ITEMS | typeof QUESTS;

export type AddListKey = 'armes' | 'capacites' | 'sorts' | 'inventaire' | 'liens_magiques' | 'quetes';

export interface ListTarget {
  key: AddListKey;
  list: List;
  section: TileId;
  /** Row field holding the entry's title. Empty for single-field lists. */
  titleField: string;
  quantityField?: string;
  names: readonly string[];
  titleKey: TranslationKey;
}

/**
 * The single description of everything the palette can append to. Matching, labels and
 * row creation all read this registry instead of repeating section and field names.
 */
export const LIST_TARGETS: Record<AddListKey, ListTarget> = {
  armes: {
    key: 'armes',
    list: WEAPONS,
    section: 'armes',
    titleField: 'nom',
    names: ['arme', 'armes', 'weapon', 'weapons'],
    titleKey: 'addWeapon',
  },
  capacites: {
    key: 'capacites',
    list: CLASS_FEATURES,
    section: 'capacites',
    titleField: 'titre',
    names: ['capacite', 'capacites', 'competence de classe', 'class feature', 'feature'],
    titleKey: 'addFeature',
  },
  sorts: {
    key: 'sorts',
    list: SPELLS,
    section: 'sorts',
    titleField: 'nom',
    names: ['sort', 'sorts', 'spell', 'spells'],
    titleKey: 'addSpell',
  },
  inventaire: {
    key: 'inventaire',
    list: INVENTORY,
    section: 'equipement',
    titleField: 'nom',
    quantityField: 'quantite',
    names: ['equipement', 'equipment', 'objet', 'objets', 'inventaire', 'inventory', 'item', 'items'],
    titleKey: 'addItem',
  },
  liens_magiques: {
    key: 'liens_magiques',
    list: MAGIC_ITEMS,
    section: 'equipement',
    titleField: '',
    names: ['lien', 'lien magique', 'liens magiques', 'objet magique', 'objets magiques', 'magic item', 'magic items'],
    titleKey: 'addMagicItemLink',
  },
  quetes: {
    key: 'quetes',
    list: QUESTS,
    section: 'quetes',
    titleField: 'titre',
    names: ['quete', 'quetes', 'quest', 'quests'],
    titleKey: 'addQuest',
  },
};

/** Uniform access to the two historical list descriptor shapes. */
export const listField = (list: List, row: number, name?: string) => (
  name
    ? (list.field as (row: number, name: string) => string)(row, name)
    : (list.field as (row: number) => string)(row)
);

export const ADD_TARGETS: readonly ListTarget[] = Object.values(LIST_TARGETS);

export const isAddListKey = (value: string): value is AddListKey => (
  Object.prototype.hasOwnProperty.call(LIST_TARGETS, value)
);
