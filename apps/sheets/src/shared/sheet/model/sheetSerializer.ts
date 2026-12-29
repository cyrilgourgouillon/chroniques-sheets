import type { SheetList } from '@/shared/sheet/sheetLists';
import type { SheetData } from '@/shared/sheet/types';
import { isStoredRollExpression } from '@/features/dice/model/rollExpressions';
import { isFormerSheetField, SHEET_FIELD_OF_PREFERENCE } from '../../preferences/formerSheetFields';
import { version as APP_VERSION } from '../../../../package.json';
import { DEFAULT_THEME } from '../defaults';
import {
  CLASS_FEATURES,
  CLASS_FEATURES_USED,
  COMPANIONS,
  INVENTORY,
  MAGIC_ITEMS,
  QUESTS,
  SPELLS,
  WEAPONS,
} from '../sheetLists';
import { ABILITIES, SKILLS } from '../abilities';
import { isOlderVersion, withRowsShown } from './olderSheets';
import { listRowCount, MAX_LIST_ROWS } from './sheetRows';

const FORMAT_VERSION = '2.0';
const FALLBACK_FILE_NAME = 'kresk';
const ILLEGAL_FILE_NAME_CHARS = /[\\/:*?"<>|]/g;
const ARRAY_LISTS = [
  {
    key: 'weapons', path: ['weapons'], list: WEAPONS, fields: WEAPONS.fields, rowPattern: /^arme(\d+)_/,
  },
  {
    key: 'spells', path: ['spells', 'known'], list: SPELLS, fields: SPELLS.fields, rowPattern: /^sort(\d+)_/,
  },
  {
    key: 'classFeatures',
    path: ['classFeatures'],
    list: CLASS_FEATURES,
    fields: [
      'titre', 'description', 'innee', 'repos_court', 'repos_long', 'utilisee', 'combat', 'replie',
      'usages_max', 'usages_depenses', 'recup_court', 'recup_long', 'recup_court_quantite', 'recup_long_quantite',
      'jets',
    ],
    rowPattern: /^capacite(?:_utilisee)?(\d+)/,
    field: (row: number, name: string) => {
      if (name === 'titre') return CLASS_FEATURES.field(row);
      if (name === 'utilisee') return CLASS_FEATURES_USED.field(row);
      return CLASS_FEATURES.field(row, name);
    },
  },
  {
    key: 'inventory', path: ['equipment', 'inventory'], list: INVENTORY, fields: INVENTORY.fields, rowPattern: /^inventaire(\d+)_/,
  },
  {
    key: 'quests', path: ['quests'], list: QUESTS, fields: QUESTS.fields, rowPattern: /^quete(\d+)_/,
  },
  {
    // Most sheets have none: those say nothing about it.
    key: 'companions', path: ['companions'], list: COMPANIONS, fields: COMPANIONS.fields, rowPattern: /^compagnon(\d+)_/, isOptional: true,
  },
];
const SIMPLE_ARRAY_LISTS = [
  {
    key: 'magicItems', path: ['equipment', 'magicItems'], list: MAGIC_ITEMS, rowPattern: /^lien_magique(\d+)$/,
  },
];
const LIST_FIELD_PATTERN = /^(?:arme\d+_|sort\d+_|capacite\d+(?:_|$)|capacite_utilisee\d+$|inventaire\d+_|quete\d+_|compagnon\d+_|lien_magique\d+$|trait\d+$|(?:armes|sorts|capacites|inventaire|quetes|compagnons|liens_magiques)_lignes$)/;
const EXTRA_SETTINGS = 'extra_settings';
const TRAIT_FIELD_PATTERN = /^trait(\d+)$/;
const SPELL_SLOT_PATTERN = /^emplacement_sort_(\d+)_(\d+)$/;
const SPELL_SLOT_OVERRIDE_PATTERN = /^emplacements_sorts_niveau_(\d+)$/;
const ROLL_EXPRESSIONS_FIELD_PATTERN = /^(?:(?:arme|sort|capacite|inventaire)\d+_jets|jets_favoris)$/;

type Path = readonly string[];
type JsonRecord = Record<string, unknown>;

const SCALAR_FIELDS = new Map<string, Path>();
const addFields = (path: Path, fields: string[]) => {
  fields.forEach((field) => SCALAR_FIELDS.set(field, [...path, field]));
};
const addFieldMap = (path: Path, fields: Record<string, string>) => {
  Object.entries(fields).forEach(([field, name]) => SCALAR_FIELDS.set(field, [...path, name]));
};

addFieldMap(['character', 'identity'], {
  nom: 'name',
  nom_personnage: 'characterName',
  classe: 'class',
  sous_classe: 'subclass',
  espece: 'species',
  historique: 'background',
  alignement: 'alignment',
});
addFieldMap(['character', 'background'], {
  trait_personnalite: 'personality',
  ideal: 'ideal',
  lien: 'bond',
  defaut: 'flaw',
  histoire: 'storyFlag',
  histoire_skill: 'historySkillNotes',
});
SCALAR_FIELDS.set('apparence', ['character', 'appearance', 'description']);
addFieldMap(['character', 'appearance', 'avatar'], {
  avatar_gender: 'gender',
  avatar_race: 'race',
  avatar_skin_color: 'skinColor',
  avatar_hair_style: 'hairStyle',
  avatar_beard_style: 'beardStyle',
  avatar_hair_color: 'hairColor',
  avatar_shirt_color: 'shirtColor',
  avatar_shirt_style: 'shirtStyle',
  avatar_trousers_color: 'trousersColor',
  avatar_trousers_style: 'trousersStyle',
  avatar_weapon: 'weapon',
  avatar_hat_color: 'hatColor',
  avatar_hat_style: 'hatStyle',
  avatar_glasses: 'glasses',
  avatar_scene: 'scene',
});

addFieldMap(['life'], {
  niveau: 'level',
  px: 'experience',
  inspiration: 'inspiration',
});
addFieldMap(['life', 'hitPoints'], {
  points_vie_max: 'maximum',
  points_vie_actuel: 'current',
  points_vie_temp: 'temporary',
});
addFieldMap(['life', 'hitDice'], {
  des_vie: 'remaining',
  des_vie_max: 'maximum',
  des_vie_type: 'die',
});
addFieldMap(['life', 'deathSaves'], {
  mort_succes: 'successes',
  mort_echecs: 'failures',
});

ABILITIES.forEach(({ key }) => {
  SCALAR_FIELDS.set(key, ['characteristics', 'abilities', key]);
  SCALAR_FIELDS.set(`save_${key}`, ['characteristics', 'savingThrows', key]);
});
addFieldMap(['characteristics'], { bonus_maitrise: 'proficiencyBonus' });
SKILLS.forEach(({ key }) => {
  SCALAR_FIELDS.set(key, ['characteristics', 'skills', key, 'proficient']);
  SCALAR_FIELDS.set(`${key}_particularite`, ['characteristics', 'skills', key, 'multiplier']);
});
SCALAR_FIELDS.set('discretion_particularite', ['characteristics', 'skills', 'discretion', 'multiplier']);

addFieldMap(['combat'], {
  etats: 'conditions',
  epuisement: 'exhaustion',
  concentration: 'concentration',
  concentration_dd: 'concentrationSave',
  effets: 'effects',
  durees: 'durations',
  classe_armure: 'armorClass',
  bouclier: 'shield',
  initiative: 'initiative',
  vitesse: 'speed',
  taille: 'size',
  perception_passive: 'passivePerception',
});

addFieldMap(['combat', 'turn'], {
  tour: 'round',
  tour_action: 'action',
  tour_bonus: 'bonusAction',
  tour_reaction: 'reaction',
});

addFieldMap(['spells', 'casting'], {
  caracteristique_incantation: 'ability',
  modificateur_incantation: 'modifier',
  dd_sauvegarde: 'saveDifficulty',
  bonus_attaque_sort: 'attackBonus',
});
SCALAR_FIELDS.set('magie_pacte', ['spellSlots', 'pactMagic']);
SCALAR_FIELDS.set('progression_sorts', ['spellSlots', 'progression']);

addFieldMap(['proficiencies', 'armor'], {
  armures_legeres: 'light',
  armures_intermediaires: 'medium',
  armures_lourdes: 'heavy',
  armures_boucliers: 'shields',
});
addFieldMap(['proficiencies'], {
  armes_maitrises: 'weapons',
  outils_maitrises: 'tools',
  langues: 'languages',
});

addFieldMap(['equipment', 'currency'], {
  pc: 'copper',
  pa: 'silver',
  pe: 'electrum',
  po: 'gold',
  pp: 'platinum',
});
addFieldMap(['equipment'], { equipement: 'notes' });
addFields(['notes'], ['notes']);
SCALAR_FIELDS.set('jets_favoris', ['favoriteRolls']);
addFieldMap(['settings'], {
  theme: 'theme',
  jeu_de_des: 'diceSet',
  couleur_d20: 'd20Color',
  textarea_mode: 'textAreaMode',
  compact_lists: 'compactLists',
  compact_weapons: 'compactWeapons',
  compact_spells: 'compactSpells',
  tile_layout: 'tileLayout',
  combat_summary_layout: 'combatSummaryLayout',
  quest_status_filter: 'questStatusFilter',
  tri_competences: 'skillSort',
});
Object.entries(SHEET_FIELD_OF_PREFERENCE).forEach(([name, field]) => SCALAR_FIELDS.set(field, ['settings', name]));

export const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
const hasOwn = (value: object, key: PropertyKey) => Object.prototype.hasOwnProperty.call(value, key);
const FORBIDDEN_PATH_SEGMENTS = new Set(['__proto__', 'prototype', 'constructor']);
const isSafePathSegment = (segment: unknown) => typeof segment === 'string' && !FORBIDDEN_PATH_SEGMENTS.has(segment);

/** Refuses prototype-mutating names instead of writing through the object prototype. */
const setPath = (target: JsonRecord, path: Path, value: unknown) => {
  const name = path.at(-1);
  if (name === undefined || path.some((key) => !isSafePathSegment(key))) return;
  let current = target;
  path.slice(0, -1).forEach((key) => {
    const existing = current[key];
    const next = isRecord(existing) ? existing : {};
    if (next !== existing) {
      Object.defineProperty(current, key, {
        value: next, enumerable: true, configurable: true, writable: true,
      });
    }
    current = next;
  });
  Object.defineProperty(current, name, {
    value, enumerable: true, configurable: true, writable: true,
  });
};

const getPath = (target: unknown, path: Path): unknown => {
  let current = target;
  for (const key of path.slice(0, -1)) {
    if (!isRecord(current) || !hasOwn(current, key)) return undefined;
    current = current[key];
  }
  if (current === undefined || current === null) return undefined;
  if (!isRecord(current)) throw new TypeError(`Expected "${path.join('.')}" to contain an object`);
  const name = path.at(-1);
  return name !== undefined && hasOwn(current, name) ? current[name] : undefined;
};

/** Some fields of a sheet, on their own, in the shape that every import understands. */
export const groupFields = (data: SheetData, fields: readonly string[]) => {
  const modules: JsonRecord = {};
  fields.forEach((field) => {
    const path = SCALAR_FIELDS.get(field);
    if (path && data[field] !== undefined) setPath(modules, path, data[field]);
  });
  return modules;
};

export const DEFAULT_TEXTAREA_MODE = 'edit';

const serializedRowCount = (data: SheetData, list: Pick<SheetList, 'key' | 'defaultRows'>, rowPattern: RegExp) => {
  // A hostile or legacy sheet may name a huge row index. Rendering and
  // serializing stay bounded; the UI's list count is authoritative below it.
  const highestStoredRow = Object.keys(data).reduce((highest, key) => {
    const match = key.match(rowPattern);
    return match ? Math.min(MAX_LIST_ROWS, Math.max(highest, Number(match[1]))) : highest;
  }, 0);
  return Math.max(listRowCount(data, list), highestStoredRow);
};

export const normalizeTextAreaMode = (data: SheetData) => ({
  ...data,
  textarea_mode: data.textarea_mode === 'visual' ? 'visual' : DEFAULT_TEXTAREA_MODE,
});

/** Comfort settings belong to the browser. Those of an older sheet are read, but no longer written. */
const withoutPreferences = (data: SheetData) => Object.fromEntries(Object.entries(data).filter(([field]) => !isFormerSheetField(field)));

export const normalizeCompactLists = (data: SheetData) => {
  const normalized = { ...data };
  if (normalized.compact_lists !== undefined) {
    if (normalized.compact_weapons === undefined) normalized.compact_weapons = normalized.compact_lists;
    if (normalized.compact_spells === undefined) normalized.compact_spells = normalized.compact_lists;
    delete normalized.compact_lists;
  }
  return normalized;
};

/**
 * Converts the flat UI model to the array-based on-disk and stored format.
 *
 * The output is deterministic unless `timestamp` is set: local storage and a linked
 * file (possibly versioned) only change when the sheet does. Downloads carry the date.
 */
export const serializeSheet = (data: SheetData, { timestamp = false }: { timestamp?: boolean } = {}) => {
  const normalized = normalizeCompactLists(withoutPreferences(normalizeTextAreaMode(data)));
  const modules: JsonRecord = {};
  if (isRecord(normalized[EXTRA_SETTINGS])) {
    Object.entries(structuredClone(normalized[EXTRA_SETTINGS])).forEach(([key, value]) => {
      setPath(modules, ['settings', key], value);
    });
  }

  Object.entries(normalized).forEach(([key, value]) => {
    if (key === EXTRA_SETTINGS) return;
    const sectionFold = key.match(/^section_(.+)_replie$/);
    if (sectionFold) {
      setPath(modules, ['settings', 'sections', sectionFold[1], 'folded'], value);
      return;
    }
    if (LIST_FIELD_PATTERN.test(key) || SPELL_SLOT_PATTERN.test(key) || SPELL_SLOT_OVERRIDE_PATTERN.test(key)) {
      return;
    }
    const path = SCALAR_FIELDS.get(key);
    if (path) {
      setPath(modules, path, value);
      return;
    }
    setPath(modules, ['other', key], value);
  });

  ARRAY_LISTS.forEach(({
    path, list, fields, field = list.field, rowPattern, isOptional = false,
  }) => {
    const rows = Array.from({ length: serializedRowCount(data, list, rowPattern) }, (_, row) => Object.fromEntries(
      fields.flatMap((name) => {
        const fieldName = field(row, name);
        return fieldName in normalized ? [[name, normalized[fieldName]]] : [];
      }),
    ));
    if (!isOptional || rows.some((row) => Object.keys(row).length > 0)) setPath(modules, path, rows);
  });

  SIMPLE_ARRAY_LISTS.forEach(({ path, list, rowPattern }) => {
    setPath(modules, path, Array.from({ length: serializedRowCount(data, list, rowPattern) }, (_, row) => {
      const field = list.field(row);
      return field in normalized ? normalized[field] : '';
    }));
  });

  const traitRows = Object.entries(normalized)
    .flatMap(([key]) => {
      const match = key.match(TRAIT_FIELD_PATTERN);
      return match ? [Number(match[1])] : [];
    });
  const traitCount = Math.min(MAX_LIST_ROWS, traitRows.reduce((highest, row) => Math.max(highest, row), 0));
  setPath(modules, ['character', 'traits'], Array.from({ length: traitCount }, (_, index) => normalized[`trait${index + 1}`] || ''));

  const spellSlots: { level: number; override?: unknown; slots?: { number: number; used: unknown }[] }[] = [];
  const slotNumbers = new Map<number, Map<number, unknown>>();
  Object.entries(normalized).forEach(([key, value]) => {
    const slot = key.match(SPELL_SLOT_PATTERN);
    if (slot) {
      const [, level, number] = slot;
      const levelNumber = Number(level);
      const slotNumber = Number(number);
      const slots = slotNumbers.get(levelNumber) || new Map<number, unknown>();
      slots.set(slotNumber, value);
      slotNumbers.set(levelNumber, slots);
      return;
    }
    const override = key.match(SPELL_SLOT_OVERRIDE_PATTERN);
    if (override) {
      const levelNumber = Number(override[1]);
      const levelData = spellSlots.find((entry) => entry.level === levelNumber) || { level: levelNumber };
      levelData.override = value;
      if (!spellSlots.includes(levelData)) spellSlots.push(levelData);
    }
  });
  slotNumbers.forEach((slots, level) => {
    const levelData = spellSlots.find((entry) => entry.level === level) || { level };
    levelData.slots = [...slots.entries()]
      .sort(([a], [b]) => a - b)
      .map(([number, used]) => ({ number, used }));
    if (!spellSlots.includes(levelData)) spellSlots.push(levelData);
  });
  setPath(modules, ['spellSlots', 'levels'], spellSlots.sort((a, b) => a.level - b.level));

  return JSON.stringify(
    {
      metadata: {
        name: data.nom_personnage || 'Sans titre',
        classe: data.classe || '',
        niveau: data.niveau || '',
        theme: data.theme || DEFAULT_THEME,
        ...(timestamp ? { generatedAt: new Date().toISOString() } : {}),
        version: APP_VERSION,
        formatVersion: FORMAT_VERSION,
      },
      ...modules,
    },
    null,
    2,
  );
};

/** Move notes stored in legacy class-feature titles/traits into descriptions. */
export const normalizeClassFeatureNotes = (data: SheetData) => {
  const normalized = { ...data };
  const featureRows = new Map<number, unknown>();

  Object.keys(data).forEach((key) => {
    const match = key.match(/^capacite(\d+)$/);
    if (match) featureRows.set(Number(match[1]), data[key]);
  });

  const moveNote = (row: number, title: string, note: string) => {
    const cleanTitle = title.trim();
    const cleanNote = note.trim();
    if (!cleanTitle || !cleanNote) return;

    normalized[`capacite${row}`] = cleanTitle;
    const descriptionField = `capacite${row}_description`;
    if (!normalized[descriptionField]) normalized[descriptionField] = cleanNote;
    featureRows.set(row, cleanTitle);
  };

  // Some older sheets kept the title and note together in `capaciteN`.
  featureRows.forEach((title, row) => {
    if (typeof title !== 'string') return;
    const separator = title.indexOf(':');
    if (separator >= 0) moveNote(row, title.slice(0, separator), title.slice(separator + 1));

    const descriptionField = `capacite${row}_description`;
    const legacyNote = data[`capacite${row}_note`] || data[`capacite${row}_notes`];
    if (!normalized[descriptionField] && typeof legacyNote === 'string' && legacyNote.trim()) {
      normalized[descriptionField] = legacyNote.trim();
    }
  });

  // Older exports also stored class features in `traitN` as “Title: note”.
  Object.keys(data).forEach((key) => {
    const match = key.match(/^trait\d+$/);
    if (!match || typeof data[key] !== 'string') return;
    const separator = data[key].indexOf(':');
    if (separator < 0) return;

    const legacyTitle = data[key].slice(0, separator).trim();
    const row = [...featureRows.entries()].find(([, title]) => typeof title === 'string' && title.trim().toLocaleLowerCase() === legacyTitle.toLocaleLowerCase())?.[0];
    if (row !== undefined) moveNote(row, String(featureRows.get(row) ?? ''), data[key].slice(separator + 1));
  });

  return normalized;
};

/**
 * Fields of one growable list in the flat model, with its row count — `undefined` when the
 * list has its default size, so the count field is dropped. `where` names the list in errors.
 */
interface RowList {
  list: SheetList;
  fields: readonly string[];
  field?: SheetList['field'];
}

const objectRowFields = (rows: unknown, {
  list, fields, field = list.field,
}: RowList, where: string): Record<string, unknown> => {
  if (!Array.isArray(rows)) throw new TypeError(`Expected "${where}" to be an array`);
  const rowCount = Math.min(MAX_LIST_ROWS, Math.max(1, rows.length));
  return Object.fromEntries([
    [`${list.key}_lignes`, rowCount === list.defaultRows ? undefined : String(rowCount)],
    ...rows.slice(0, MAX_LIST_ROWS).flatMap((row, index) => {
      if (!isRecord(row)) throw new TypeError(`Expected "${where}[${index}]" to be an object`);
      return fields.filter((name: string) => name in row).map((name: string) => [field(index, name), row[name]]);
    }),
  ]);
};

const stringRowFields = (rows: unknown, list: typeof MAGIC_ITEMS, where: string): Record<string, unknown> => {
  if (!Array.isArray(rows)) throw new TypeError(`Expected "${where}" to be an array`);
  const rowCount = Math.min(MAX_LIST_ROWS, Math.max(1, rows.length));
  return Object.fromEntries([
    [`${list.key}_lignes`, rowCount === list.defaultRows ? undefined : String(rowCount)],
    ...rows.slice(0, MAX_LIST_ROWS).map((value, index) => {
      if (typeof value !== 'string') throw new TypeError(`Expected "${where}[${index}]" to be a string`);
      return [list.field(index), value];
    }),
  ]);
};

const traitFields = (traits: unknown, where: string): Record<string, unknown> => {
  if (!Array.isArray(traits)) throw new TypeError(`Expected "${where}" to be an array`);
  return Object.fromEntries(traits.slice(0, MAX_LIST_ROWS).map((value, index) => {
    if (typeof value !== 'string') throw new TypeError(`Expected "${where}[${index}]" to be a string`);
    return [`trait${index + 1}`, value];
  }));
};

/** Drops the fields set to `undefined` — row counts that went back to their default. */
const withoutUndefined = (fields: Record<string, unknown>) => Object.fromEntries(
  Object.entries(fields).filter(([, value]) => value !== undefined),
);

const flattenArrayLists = (character: JsonRecord, lists: JsonRecord) => withoutUndefined({
  ...character,
  ...Object.assign({}, ...ARRAY_LISTS
    .filter((definition) => definition.key in lists)
    .map((definition) => objectRowFields(lists[definition.key], definition, definition.key))),
  ...Object.assign({}, ...SIMPLE_ARRAY_LISTS
    .filter(({ key }) => key in lists)
    .map(({ key, list }) => stringRowFields(lists[key], list, key))),
  ...('traits' in lists ? traitFields(lists.traits, 'traits') : {}),
});

const isPositiveInteger = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 1;

const flattenModules = (modules: JsonRecord) => {
  const flattened: Record<string, unknown> = {};
  SCALAR_FIELDS.forEach((path, key) => {
    const value = getPath(modules, path);
    if (value !== undefined) flattened[key] = value;
  });

  const knownModules = ['character', 'life', 'characteristics', 'combat', 'spells', 'spellSlots', 'equipment', 'proficiencies', 'notes', 'settings', 'other'];
  knownModules.forEach((module) => {
    const value = modules[module];
    if (value !== undefined && !isRecord(value)) throw new TypeError(`Expected "${module}" to be an object`);
  });

  const traits = getPath(modules, ['character', 'traits']);
  if (traits !== undefined) Object.assign(flattened, traitFields(traits, 'character.traits'));

  ARRAY_LISTS.forEach((definition) => {
    const rows = getPath(modules, definition.path);
    if (rows !== undefined) Object.assign(flattened, objectRowFields(rows, definition, definition.path.join('.')));
  });

  SIMPLE_ARRAY_LISTS.forEach(({ path, list }) => {
    const rows = getPath(modules, path);
    if (rows !== undefined) Object.assign(flattened, stringRowFields(rows, list, path.join('.')));
  });

  const extraSettings = Object.fromEntries(Object.entries(modules.settings ?? {}));
  SCALAR_FIELDS.forEach(([module, name]) => {
    if (module === 'settings') delete extraSettings[name];
  });
  const foldedSections = getPath(modules, ['settings', 'sections']);
  if (foldedSections !== undefined) {
    if (!isRecord(foldedSections)) throw new TypeError('Expected "settings.sections" to be an object');
    const sectionSettings = Object.fromEntries(Object.entries(foldedSections).map(([section, state]) => {
      if (!isRecord(state)) throw new TypeError(`Expected "settings.sections.${section}" to be an object`);
      const { folded, ...extra } = state;
      if ('folded' in state) flattened[`section_${section}_replie`] = folded;
      return { section, extra, kept: Object.keys(extra).length > 0 || !('folded' in state) };
    }).filter(({ kept }) => kept).map(({ section, extra }) => [section, extra]));
    if (Object.keys(sectionSettings).length) extraSettings.sections = sectionSettings;
    else delete extraSettings.sections;
  }
  if (Object.keys(extraSettings).length) flattened[EXTRA_SETTINGS] = extraSettings;

  const slots = modules.spellSlots;
  if (slots !== undefined) {
    if (!isRecord(slots)) throw new TypeError('Expected "spellSlots" to be an object');
    if ('pactMagic' in slots) flattened.magie_pacte = slots.pactMagic;
    if ('progression' in slots) flattened.progression_sorts = slots.progression;
    if ('levels' in slots) {
      if (!Array.isArray(slots.levels)) throw new TypeError('Expected "spellSlots.levels" to be an array');
      slots.levels.forEach((levelData, index) => {
        if (!isRecord(levelData) || !isPositiveInteger(levelData.level)) {
          throw new TypeError(`Expected "spellSlots.levels[${index}]" to have a positive integer level`);
        }
        if ('override' in levelData) {
          flattened[`emplacements_sorts_niveau_${levelData.level}`] = levelData.override;
        }
        if (levelData.slots !== undefined) {
          if (!Array.isArray(levelData.slots)) throw new TypeError(`Expected "spellSlots.levels[${index}].slots" to be an array`);
          levelData.slots.forEach((slot, slotIndex) => {
            if (!isRecord(slot) || !isPositiveInteger(slot.number) || !('used' in slot)) {
              throw new TypeError(`Expected "spellSlots.levels[${index}].slots[${slotIndex}]" to have a positive integer number and used value`);
            }
            flattened[`emplacement_sort_${levelData.level}_${slot.number}`] = slot.used;
          });
        }
      });
    }
  }

  if (modules.other !== undefined && !isRecord(modules.other)) throw new TypeError('Expected "other" to be an object');
  if (isRecord(modules.other)) {
    Object.entries(modules.other).forEach(([key, value]) => {
      if (isSafePathSegment(key)) flattened[key] = value;
    });
  }
  return withoutUndefined(flattened);
};

/** Stored as JSON structures: what weighs on the character, and layout settings. */
const STRUCTURED_FIELDS = new Set(['etats', 'effets', 'durees', 'tile_layout', 'tile_order', 'tile_sides', 'tile_widths', 'combat_summary_layout', EXTRA_SETTINGS]);

/**
 * The interface reads most fields as text. A hand-edited or foreign file can hold
 * numbers, booleans or nested objects: numbers and booleans become their text form
 * (`5` → `'5'`, `true` → `'true'`), anything else is dropped instead of crashing a panel.
 */
export const coerceFieldValues = (data: Record<string, unknown>) => Object.fromEntries(Object.entries(data).flatMap(([key, value]): [string, unknown][] => {
  if (FORBIDDEN_PATH_SEGMENTS.has(key)) return [];
  if (ROLL_EXPRESSIONS_FIELD_PATTERN.test(key)) {
    return Array.isArray(value) && value.every(isStoredRollExpression)
      ? [[key, value]]
      : [];
  }
  if (typeof value === 'string') return [[key, value]];
  if (typeof value === 'number' && Number.isFinite(value)) return [[key, String(value)]];
  if (typeof value === 'boolean') return [[key, String(value)]];
  if (STRUCTURED_FIELDS.has(key) && value !== null && typeof value === 'object') return [[key, value]];
  return [];
}));

/** Accepts grouped v2, the previous in-progress v2 shape, legacy envelopes, and bare field maps. */
export const isSheetField = (key: string) => SCALAR_FIELDS.has(key) || STRUCTURED_FIELDS.has(key)
  || LIST_FIELD_PATTERN.test(key) || SPELL_SLOT_PATTERN.test(key) || SPELL_SLOT_OVERRIDE_PATTERN.test(key)
  || /^section_.+_replie$/.test(key);

export const parseSheet = (text: string, { validateFields = false } = {}) => {
  const parsed = JSON.parse(text);
  if (!isRecord(parsed)) throw new TypeError('Expected a JSON object');

  if ((isRecord(parsed.metadata) && parsed.metadata.type === 'collection') || ('schemaVersion' in parsed && 'characters' in parsed)) {
    throw new TypeError('Expected an individual sheet');
  }

  const grouped = ['life', 'characteristics', 'spellSlots', 'character', 'settings', 'proficiencies', 'equipment', 'classFeatures']
    .some((key) => key in parsed);
  const historicalLists = 'lists' in parsed && 'character' in parsed;
  let data;
  if (historicalLists) {
    if (!isRecord(parsed.character)) throw new TypeError('Expected "character" to be an object');
    const lists = parsed.lists ?? {};
    if (!isRecord(lists)) throw new TypeError('Expected "lists" to be an object');
    data = flattenArrayLists(parsed.character, lists);
  } else if (grouped) {
    data = flattenModules(parsed);
  } else {
    data = isRecord(parsed.data) ? parsed.data : parsed;
  }

  const fields = coerceFieldValues(data);
  if (validateFields && Object.keys(data).some((key) => isSheetField(key) && !Object.hasOwn(fields, key))) {
    throw new TypeError('Invalid character field value');
  }
  const isCurrentShape = grouped && !historicalLists;
  const normalized = normalizeCompactLists(normalizeTextAreaMode(isCurrentShape ? fields : normalizeClassFeatureNotes(fields)));
  const version = isRecord(parsed.metadata) ? parsed.metadata.version : undefined;
  // The other shapes are all older. One in the current shape that does not say was written by hand, and means what it says.
  return (version === undefined ? !isCurrentShape : isOlderVersion(version)) ? withRowsShown(normalized) : normalized;
};

export const sheetFileName = (data: SheetData) => {
  const name = String(data.nom_personnage || FALLBACK_FILE_NAME).trim().replace(ILLEGAL_FILE_NAME_CHARS, '-');
  return `${name || FALLBACK_FILE_NAME}.json`;
};
