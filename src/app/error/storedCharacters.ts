import {
  COLLECTION_KEY, isRecord, serializeCollectionFile, LEGACY_SHEET_KEY, type CharacterCollection,
} from '@/shared/sheet/model';
import { characterDetail, characterName } from '@/shared/sheet/characterLabels';
import { characterIdFromRoute, characterPath } from '../characterRoutes';

export interface StoredCharacter {
  id: string;
  label: string;
  detail: string;
  path: string;
  /** The one the address points to: the first suspect. */
  isOpen: boolean;
}

const ROUTE_ID = /^#\/(?:characters|personnages)\/([^/?]+)/;

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

/** Read with the least possible trust: whatever broke the page may be in there. */
function readCollection(): CharacterCollection | null {
  try {
    const value: unknown = JSON.parse(read(COLLECTION_KEY) ?? 'null');
    return isRecord(value) && isRecord(value.characters) ? value as unknown as CharacterCollection : null;
  } catch {
    return null;
  }
}

export function storedCharacters(hash: string): StoredCharacter[] {
  const collection = readCollection();
  if (!collection) return [];
  const openId = characterIdFromRoute(ROUTE_ID.exec(hash)?.[1], collection.routeAliases) ?? collection.activeCharacterId;
  return Object.entries(collection.characters).flatMap(([id, entry]) => {
    if (!isRecord(entry) || !isRecord(entry.data)) return [];
    return [{
      id,
      label: characterName(entry.data),
      detail: characterDetail(entry.data),
      path: characterPath(id, collection.routeAliases),
      isOpen: id === openId,
    }];
  });
}

/** A backup the file menu can import again. Failing that, exactly what the browser holds. */
export function backupFile(): { contents: string; name: string } | null {
  const collection = readCollection();
  if (collection && Object.keys(collection.characters).length) return { contents: serializeCollectionFile(collection), name: 'chroniques-sauvegarde.json' };
  const raw = read(COLLECTION_KEY) ?? read(LEGACY_SHEET_KEY);
  return raw === null ? null : { contents: raw, name: 'fiche-secours.json' };
}
