/* eslint-disable max-classes-per-file -- collection errors identify the recovery path */
import { version as APP_VERSION } from '../../../../package.json';
import type { SheetData } from '../types';
import { isOlderSave, isOlderVersion, withRowsShown } from './olderSheets';
import {
  coerceFieldValues, isRecord, isSheetField, parseSheet,
} from './sheetSerializer';

/** The single sheet of the versions before 4.0. It is read once, and never changed. */
export const LEGACY_SHEET_KEY = 'perso_sheet';
/** Where an unreadable one is kept before anything else is saved. */
const CORRUPT_STORAGE_KEY = 'perso_sheet_corrompu';

export const COLLECTION_KEY = 'perso_characters';
const SCHEMA_VERSION = 1;
const COLLECTION_FORMAT_VERSION = 1;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROUTE_ALIAS = /^[0-9a-z]{8}$/;

export interface CharacterEntry {
  id: string;
  createdAt: string;
  updatedAt: string;
  data: SheetData;
}

export interface CharacterCollection {
  schemaVersion: typeof SCHEMA_VERSION;
  activeCharacterId: string | null;
  characters: Record<string, CharacterEntry>;
  /** Owner of the 3.3 file handle, local to this browser. */
  legacyLinkedCharacterId?: string;
  generation?: string;
  /** Local aliases are reserved even when their characters are deleted. */
  routeAliases?: Record<string, string>;
}

export class CollectionConflict extends Error {}
export class InvalidCollection extends Error {
  constructor(readonly raw: string, options?: ErrorOptions) {
    super('Invalid character collection', options);
  }
}

export function characterFileScope(collection: CharacterCollection, entry: CharacterEntry): string | undefined {
  if (entry.id === collection.legacyLinkedCharacterId) return undefined;
  return `${collection.generation ?? ''}:${entry.id}:${entry.createdAt}`;
}

export const emptyCollection = (): CharacterCollection => ({
  schemaVersion: SCHEMA_VERSION,
  activeCharacterId: null,
  characters: {},
});

export const sameJson = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const entries = Object.entries(a);
  const other = new Map(Object.entries(b));
  return entries.length === other.size
    && entries.every(([key, value]) => other.has(key) && sameJson(value, other.get(key)));
};

const isCharacterEntry = (id: string, entry: unknown): entry is CharacterEntry => UUID.test(id) && isRecord(entry) && entry.id === id
  && typeof entry.createdAt === 'string' && Number.isFinite(Date.parse(entry.createdAt))
  && typeof entry.updatedAt === 'string' && Number.isFinite(Date.parse(entry.updatedAt))
  && isRecord(entry.data) && sameJson(entry.data, coerceFieldValues(entry.data));

const isRouteAliases = (aliases: unknown): aliases is Record<string, string> => isRecord(aliases)
  && Object.entries(aliases).every(([alias, id]) => ROUTE_ALIAS.test(alias) && typeof id === 'string' && UUID.test(id))
  && new Set(Object.values(aliases)).size === Object.keys(aliases).length;

function validateCollection(value: unknown, allowMissingActive = false): CharacterCollection {
  if (!isRecord(value) || value.schemaVersion !== SCHEMA_VERSION || !isRecord(value.characters)) {
    throw new TypeError('Invalid collection schema');
  }
  const characters: Record<string, CharacterEntry> = {};
  Object.entries(value.characters).forEach(([id, entry]) => {
    if (!isCharacterEntry(id, entry)) throw new TypeError('Invalid character entry');
    characters[id] = entry;
  });
  const {
    activeCharacterId, legacyLinkedCharacterId, generation, routeAliases,
  } = value;
  if (activeCharacterId !== null && (typeof activeCharacterId !== 'string' || !UUID.test(activeCharacterId))) {
    throw new TypeError('Invalid active character ID');
  }
  const hasActive = typeof activeCharacterId === 'string' && Object.hasOwn(characters, activeCharacterId);
  const firstId = Object.keys(characters)[0] ?? null;
  if (!allowMissingActive && !hasActive && !(activeCharacterId === null && firstId === null)) {
    throw new TypeError('Invalid active character');
  }
  if (!allowMissingActive && legacyLinkedCharacterId !== undefined
    && (typeof legacyLinkedCharacterId !== 'string' || !UUID.test(legacyLinkedCharacterId))) {
    throw new TypeError('Invalid legacy file owner');
  }
  if (!allowMissingActive && generation !== undefined
    && (typeof generation !== 'string' || !UUID.test(generation))) {
    throw new TypeError('Invalid collection generation');
  }
  if (!allowMissingActive && routeAliases !== undefined && !isRouteAliases(routeAliases)) {
    throw new TypeError('Invalid character route aliases');
  }
  return {
    schemaVersion: SCHEMA_VERSION,
    activeCharacterId: hasActive ? activeCharacterId : firstId,
    characters,
    ...(!allowMissingActive && typeof legacyLinkedCharacterId === 'string' ? { legacyLinkedCharacterId } : {}),
    ...(!allowMissingActive && typeof generation === 'string' ? { generation } : {}),
    ...(!allowMissingActive && isRouteAliases(routeAliases) ? { routeAliases } : {}),
  };
}

function assignRouteAliases(collection: CharacterCollection, previous = collection.routeAliases) {
  const routeAliases = { ...previous };
  const assigned = new Set(Object.values(routeAliases));
  Object.keys(collection.characters).forEach((id) => {
    if (assigned.has(id)) return;
    let number = parseInt(id.replaceAll('-', '').slice(0, 10), 16);
    let alias = number.toString(36).padStart(8, '0');
    while (Object.hasOwn(routeAliases, alias)) {
      number += 1;
      alias = number.toString(36).padStart(8, '0');
    }
    routeAliases[alias] = id;
  });
  return Object.keys(routeAliases).length ? { ...collection, routeAliases } : collection;
}

export function parseIndividualFile(text: string): SheetData {
  const value = JSON.parse(text);
  if (!isRecord(value)) throw new TypeError('Expected a character object');
  const data = parseSheet(text, { validateFields: true });
  const grouped = ['character', 'life', 'characteristics', 'spellSlots', 'settings', 'proficiencies', 'equipment'].some((key) => isRecord(value[key]));
  const fields = isRecord(value.data) ? value.data : value;
  if (!grouped && !Object.keys(fields).some(isSheetField)) {
    throw new TypeError('Expected character fields');
  }
  return data;
}

/**
 * Shows everything that the sheets of the versions before 6.0 hold. In a collection, only the date of the last change
 * tells which ones they are: it stays as it was, since nobody has changed anything.
 */
export function withOlderShown(collection: CharacterCollection, areAllOlder = false): CharacterCollection {
  const older = Object.values(collection.characters).flatMap((entry) => {
    if (!areAllOlder && !isOlderSave(entry.updatedAt)) return [];
    const data = withRowsShown(entry.data);
    return data === entry.data ? [] : [[entry.id, { ...entry, data }] as const];
  });
  return older.length ? { ...collection, characters: { ...collection.characters, ...Object.fromEntries(older) } } : collection;
}

export function parseCollectionFile(text: string): CharacterCollection {
  const value = JSON.parse(text);
  if (value?.metadata?.type !== 'collection' || value.metadata.formatVersion !== COLLECTION_FORMAT_VERSION) {
    throw new TypeError('Expected a collection backup');
  }
  return withOlderShown(validateCollection(value, true), isOlderVersion(value.metadata.version));
}

export const serializeCollectionFile = ({ schemaVersion, activeCharacterId, characters }: CharacterCollection) => (
  JSON.stringify({
    metadata: {
      version: APP_VERSION,
      type: 'collection',
      formatVersion: COLLECTION_FORMAT_VERSION,
      generatedAt: new Date().toISOString(),
    },
    schemaVersion,
    activeCharacterId,
    characters,
  }, null, 2)
);

export function addCharacter(collection: CharacterCollection, data: SheetData): CharacterCollection {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  return {
    ...collection,
    activeCharacterId: id,
    characters: {
      ...collection.characters,
      [id]: {
        id, createdAt: now, updatedAt: now, data,
      },
    },
  };
}

export function mergeCharacters(current: CharacterCollection, incoming: CharacterCollection): CharacterCollection {
  const characters = { ...current.characters };
  let active = current.activeCharacterId;
  let changed = false;
  Object.values(incoming.characters).forEach((entry) => {
    const existing = characters[entry.id];
    if (existing && sameJson(existing.data, entry.data)) return;
    // A second import can encounter a copy assigned a new ID during a previous merge.
    if (existing && Object.values(characters).some((copy) => (
      copy.createdAt === entry.createdAt && copy.updatedAt === entry.updatedAt && sameJson(copy.data, entry.data)
    ))) return;
    const id = existing ? crypto.randomUUID() : entry.id;
    characters[id] = { ...entry, id };
    if (!current.activeCharacterId && (active === null || entry.id === incoming.activeCharacterId)) active = id;
    changed = true;
  });
  return changed ? { ...current, characters, activeCharacterId: active } : current;
}

export function removeCharacter(collection: CharacterCollection, id: string): CharacterCollection {
  const characters = { ...collection.characters };
  delete characters[id];
  return {
    ...collection,
    characters,
    activeCharacterId: collection.activeCharacterId === id
      ? Object.keys(characters)[0] ?? null
      : collection.activeCharacterId,
  };
}

export function readCollection(raw: string): CharacterCollection {
  try {
    return assignRouteAliases(validateCollection(JSON.parse(raw)));
  } catch {
    throw new InvalidCollection(raw);
  }
}

function writeCollection(next: CharacterCollection, previousAliases?: CharacterCollection['routeAliases']) {
  const raw = JSON.stringify(assignRouteAliases(next, previousAliases));
  // Validate before the atomic setItem. Verify that the committed payload was retained.
  const verified = readCollection(raw);
  localStorage.setItem(COLLECTION_KEY, raw);
  if (localStorage.getItem(COLLECTION_KEY) !== raw) throw new CollectionConflict();
  return verified;
}

async function withCollectionLock<T>(run: () => T): Promise<T> {
  // In browsers without Web Locks the transaction still re-reads the immediately current value.
  return navigator.locks ? navigator.locks.request(COLLECTION_KEY, async () => run()) : run();
}

export function initializeCollection(): Promise<CharacterCollection> {
  return withCollectionLock(() => {
    const stored = localStorage.getItem(COLLECTION_KEY);
    if (stored !== null) return readCollection(stored);
    const legacy = localStorage.getItem(LEGACY_SHEET_KEY);
    if (legacy === null) return emptyCollection();
    let data: SheetData;
    try {
      data = parseSheet(legacy);
    } catch {
      try {
        if (localStorage.getItem(CORRUPT_STORAGE_KEY) === null) {
          localStorage.setItem(CORRUPT_STORAGE_KEY, legacy);
        }
      } catch {
        // The original remains in the legacy key even if storage is full.
      }
      throw new InvalidCollection(legacy);
    }
    const migrated = addCharacter(emptyCollection(), data);
    try {
      return writeCollection({ ...migrated, legacyLinkedCharacterId: migrated.activeCharacterId ?? undefined });
    } catch (error) {
      // The original payload remains available for download and another migration attempt.
      throw new InvalidCollection(legacy, { cause: error });
    }
  });
}

export function changeCollection(
  change: (current: CharacterCollection) => CharacterCollection,
): Promise<CharacterCollection> {
  return withCollectionLock(() => {
    const raw = localStorage.getItem(COLLECTION_KEY);
    // An absent initial store is valid only when no legacy sheet still needs migration.
    if (raw === null && localStorage.getItem(LEGACY_SHEET_KEY) !== null) throw new CollectionConflict();
    const current = raw === null ? emptyCollection() : readCollection(raw);
    const next = change(current);
    return next === current ? current : writeCollection(next, current.routeAliases);
  });
}

export function saveCharacter(collection: CharacterCollection, base: CharacterEntry, data: SheetData, generation?: string) {
  const entry = collection.characters[base.id];
  if (collection.generation !== generation || !sameJson(entry, base)) throw new CollectionConflict();
  if (sameJson(entry.data, data)) return collection;
  return {
    ...collection,
    characters: {
      ...collection.characters,
      [entry.id]: {
        ...entry,
        data,
        updatedAt: new Date(Math.max(Date.now(), Date.parse(entry.updatedAt) + 1)).toISOString(),
      },
    },
  };
}

export function recoverCollection(expectedRaw: string): Promise<CharacterCollection> {
  return withCollectionLock(() => {
    const raw = localStorage.getItem(COLLECTION_KEY);
    if ((raw ?? localStorage.getItem(LEGACY_SHEET_KEY)) !== expectedRaw) throw new CollectionConflict();
    if (raw !== null) {
      const backupKey = `${COLLECTION_KEY}_corrompu`;
      const previous = localStorage.getItem(backupKey);
      if (previous !== null && previous !== raw) throw new CollectionConflict();
      localStorage.setItem(backupKey, raw);
      if (localStorage.getItem(backupKey) !== raw) throw new CollectionConflict();
    }
    return writeCollection(addCharacter({ ...emptyCollection(), generation: crypto.randomUUID() }, {}));
  });
}
