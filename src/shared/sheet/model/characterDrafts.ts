import type { SheetData } from '../types';
import {
  changeCollection, sameJson, saveCharacter, type CharacterCollection, type CharacterEntry,
} from './characterCollection';
import { coerceFieldValues, isRecord } from './sheetSerializer';

const DRAFT_PREFIX = 'perso_characters:draft:';

interface DraftPayload {
  id: string;
  createdAt: string;
  updatedAt: string;
  generation?: string;
  data: SheetData;
}

export interface CharacterDraft {
  key: string;
  raw: string;
  storage: Storage;
  payload: DraftPayload | null;
}

/** pagehide needs a synchronous write. The journal cannot overwrite a character or its revision. */
export function stageCharacterDraft(token: string, base: CharacterEntry, data: SheetData, generation?: string): CharacterDraft | null {
  const { id, createdAt, updatedAt } = base;
  const key = `${DRAFT_PREFIX}${token}`;
  const payload = {
    id, createdAt, updatedAt, generation, data,
  };
  const raw = JSON.stringify(payload);
  try {
    localStorage.setItem(key, raw);
    return {
      key, raw, payload, storage: localStorage,
    };
  } catch {
    try {
      sessionStorage.setItem(key, raw);
      return {
        key, raw, payload, storage: sessionStorage,
      };
    } catch {
      return null;
    }
  }
}

export function clearCharacterDraft({ key, raw, storage }: CharacterDraft) {
  try {
    if (storage.getItem(key) === raw) storage.removeItem(key);
  } catch {
    // If storage is unavailable, a future startup can retry the journal.
  }
}

function readDrafts(storage: Storage): CharacterDraft[] {
  return Array.from({ length: storage.length }, (_, index) => storage.key(index)).flatMap((key) => {
    if (!key?.startsWith(DRAFT_PREFIX)) return [];
    const raw = storage.getItem(key);
    if (raw === null) return [];
    let payload: DraftPayload | null = null;
    try {
      const parsed = JSON.parse(raw);
      if (isRecord(parsed) && typeof parsed.id === 'string'
        && typeof parsed.createdAt === 'string' && typeof parsed.updatedAt === 'string'
        && isRecord(parsed.data) && sameJson(parsed.data, coerceFieldValues(parsed.data))) {
        payload = parsed as unknown as DraftPayload;
      }
    } catch {
      // Keep malformed data downloadable.
    }
    return [{
      key, raw, storage, payload,
    }];
  });
}

export async function restoreCharacterDrafts(initial: CharacterCollection) {
  let drafts: CharacterDraft[];
  try {
    drafts = [...readDrafts(localStorage), ...readDrafts(sessionStorage)];
  } catch {
    return { collection: initial, drafts: [] };
  }
  if (!drafts.length) return { collection: initial, drafts };

  const resolved = new Set<CharacterDraft>();
  try {
    const collection = await changeCollection((current) => {
      let next = current;
      drafts.forEach((journal) => {
        const draft = journal.payload;
        if (!draft || !Object.hasOwn(next.characters, draft.id)) return;
        const entry = next.characters[draft.id];
        if (sameJson(entry.data, draft.data)) {
          resolved.add(journal);
        } else if (entry.createdAt === draft.createdAt && entry.updatedAt === draft.updatedAt
          && next.generation === draft.generation) {
          next = saveCharacter(next, entry, draft.data, draft.generation);
          resolved.add(journal);
        }
      });
      return next;
    });
    resolved.forEach(clearCharacterDraft);
    return { collection, drafts: drafts.filter((journal) => !resolved.has(journal)) };
  } catch {
    return { collection: initial, drafts };
  }
}
