import {
  useCallback, useEffect, useState,
} from 'react';
import {
  changeCollection, COLLECTION_KEY, CollectionConflict, emptyCollection, initializeCollection,
  InvalidCollection, readCollection, restoreCharacterDrafts, type CharacterCollection, type CharacterEntry,
  type CharacterDraft,
} from '@/shared/sheet/model';

export function useCharacterCollection() {
  const [collection, setCollection] = useState(emptyCollection);
  const [selected, setSelected] = useState<CharacterEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<CharacterDraft[]>([]);
  const [error, setError] = useState<Error | null>(null);

  const choose = useCallback((next: CharacterCollection) => {
    setSelected(next.characters[next.activeCharacterId] ?? null);
  }, []);

  const accept = useCallback((next: CharacterCollection) => {
    setCollection(next);
    setError(null);
    setSelected((current) => current ?? next.characters[next.activeCharacterId] ?? null);
  }, []);

  const retry = useCallback(async () => {
    try {
      const initial = await initializeCollection();
      const restored = await restoreCharacterDrafts(initial);
      accept(restored.collection);
      setDrafts(restored.drafts);
    } catch (failure) {
      setError(failure);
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
        setError(failure);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [retry, accept]);

  const change = useCallback(async (operation: (current: CharacterCollection) => CharacterCollection) => {
    try {
      const next = await changeCollection(operation);
      accept(next);
      return next;
    } catch (failure) {
      if (failure instanceof InvalidCollection) setError(failure);
      if (failure instanceof CollectionConflict) {
        // A conflicting transaction returns no snapshot. Re-read without migrating anything.
        try {
          const raw = localStorage.getItem(COLLECTION_KEY);
          if (raw !== null) accept(readCollection(raw));
        } catch (readError) {
          setError(readError);
        }
      }
      throw failure;
    }
  }, [accept]);

  return {
    collection, selected, choose, change, error, loading, retry, accept, drafts, setDrafts,
  };
}
