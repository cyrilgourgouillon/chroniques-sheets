import {
  useCallback, useEffect, useState,
} from 'react';
import {
  changeCollection, COLLECTION_KEY, CollectionConflict, emptyCollection, initializeCollection,
  InvalidCollection, readCollection, restoreCharacterDrafts, withOlderShown, type CharacterCollection,
  type CharacterDraft,
} from '@/shared/sheet/model';
import { adoptSheetPreferences } from '@/shared/preferences';
import { protectStorage } from '@/shared/utils/persist';

const asError = (failure: unknown) => (failure instanceof Error ? failure : new Error(String(failure)));

export function useCharacterCollection() {
  const [collection, setCollection] = useState(emptyCollection);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<CharacterDraft[]>([]);
  const [error, setError] = useState<Error | null>(null);

  const accept = useCallback((next: CharacterCollection) => {
    setCollection(next);
    setError(null);
  }, []);

  const retry = useCallback(async () => {
    try {
      const initial = await initializeCollection();
      const restored = await restoreCharacterDrafts(initial);
      // Once the drafts are back: they tell their sheet by what it was. A full storage keeps it as it is.
      const shown = await changeCollection(withOlderShown).catch(() => restored.collection);
      const { activeCharacterId, characters } = shown;
      if (activeCharacterId) adoptSheetPreferences(characters[activeCharacterId]?.data);
      accept(shown);
      setDrafts(restored.drafts);
    } catch (failure) {
      setError(asError(failure));
    } finally {
      setLoading(false);
    }
  }, [accept]);

  useEffect(() => {
    retry();
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || (event.key !== COLLECTION_KEY && event.key !== null)) return;
      try {
        const raw = localStorage.getItem(COLLECTION_KEY);
        if (raw === null) throw new CollectionConflict();
        accept(readCollection(raw));
      } catch (failure) {
        setError(asError(failure));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [retry, accept]);

  const change = useCallback(async (operation: (current: CharacterCollection) => CharacterCollection) => {
    try {
      const next = await changeCollection(operation);
      accept(next);
      protectStorage();
      return next;
    } catch (failure) {
      if (failure instanceof InvalidCollection) setError(asError(failure));
      if (failure instanceof CollectionConflict) {
        // A conflicting transaction returns no snapshot. Re-read without migrating anything.
        try {
          const raw = localStorage.getItem(COLLECTION_KEY);
          if (raw !== null) accept(readCollection(raw));
        } catch (readError) {
          setError(asError(readError));
        }
      }
      throw failure;
    }
  }, [accept]);

  return {
    collection, change, error, loading, retry, accept, drafts, setDrafts,
  };
}
