import {
  CLASS_FEATURES, INVENTORY, MAGIC_ITEMS, QUESTS, SPELLS, WEAPONS,
} from '@/shared/sheet/sheetLists';

type List = typeof WEAPONS | typeof CLASS_FEATURES | typeof SPELLS | typeof INVENTORY
  | typeof MAGIC_ITEMS | typeof QUESTS;

export type AddListKey = 'armes' | 'capacites' | 'sorts' | 'inventaire' | 'liens_magiques' | 'quetes';

export interface ListTarget {
  key: AddListKey;
  list: List;
  section: string;
  /** Row field holding the entry's title. Empty for single-field lists. */
  titleField: string;
  quantityField?: string;
  names: readonly string[];
  title: string;
  detail: string;
}

/**
 * The single description of everything a `>a:` command can append to.
 * Search matching, quick-action labels and row creation all read this registry
 * instead of repeating section names, field names and list objects.
 */
export const LIST_TARGETS: Record<AddListKey, ListTarget> = {
  armes: {
    key: 'armes',
    list: WEAPONS,
    section: 'armes',
    titleField: 'nom',
    names: ['arme', 'armes', 'weapon', 'weapons'],
    title: 'Ajouter une arme',
    detail: 'Nouvelle entrée · Armes',
  },
  capacites: {
    key: 'capacites',
    list: CLASS_FEATURES,
    section: 'capacites',
    titleField: 'titre',
    names: ['capacite', 'capacites', 'competence de classe', 'class feature'],
    title: 'Ajouter une capacité',
    detail: 'Nouvelle entrée · Capacités',
  },
  sorts: {
    key: 'sorts',
    list: SPELLS,
    section: 'sorts',
    titleField: 'nom',
    names: ['sort', 'sorts', 'spell', 'spells'],
    title: 'Ajouter un sort',
    detail: 'Nouvelle entrée · Sorts',
  },
  inventaire: {
    key: 'inventaire',
    list: INVENTORY,
    section: 'equipement',
    titleField: 'nom',
    quantityField: 'quantite',
    names: ['equipement', 'equipment', 'objet', 'objets', 'inventaire', 'item', 'items'],
    title: 'Ajouter un objet',
    detail: 'Nouvelle entrée · Équipement',
  },
  liens_magiques: {
    key: 'liens_magiques',
    list: MAGIC_ITEMS,
    section: 'equipement',
    titleField: '',
    names: ['lien', 'lien magique', 'liens magiques', 'objet magique', 'objets magiques', 'magic item', 'magic items'],
    title: 'Ajouter un lien magique',
    detail: 'Nouvelle entrée · Équipement',
  },
  quetes: {
    key: 'quetes',
    list: QUESTS,
    section: 'quetes',
    titleField: 'titre',
    names: ['quete', 'quetes', 'quest', 'quests'],
    title: 'Ajouter une quête',
    detail: 'Nouvelle entrée · Quêtes',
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
