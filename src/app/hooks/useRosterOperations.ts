import {
  useCallback, useEffect, useEffectEvent, useRef, useState,
} from 'react';
import { useBlocker } from 'react-router';
import {
  addCharacter, CollectionConflict, mergeCharacters, removeCharacter, sameJson, type CharacterCollection,
} from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import type { NotifyStatus } from '@/shared/types/status';
import type { useCharacterSheet } from '@/features/character';
import { t } from '@/shared/i18n';
import { characterName } from '@/shared/sheet/characterLabels';
import { confirmAction } from '../lib/confirmAction';
import type { useCharacterCollection } from './useCharacterCollection';

/** Blocks edits while characters are switched, added or removed. */
export function useRosterTransition() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  return {
    busy,
    isRunning: useCallback(() => running.current, []),
    canEdit: useCallback(() => !running.current, []),
    track: useCallback(async <T>(operation: () => Promise<T>) => {
      running.current = true;
      setBusy(true);
      try {
        return await operation();
      } finally {
        running.current = false;
        setBusy(false);
      }
    }, []),
  };
}

interface RosterOperationsOptions {
  roster: ReturnType<typeof useCharacterCollection>;
  sheet: ReturnType<typeof useCharacterSheet>;
  transition: ReturnType<typeof useRosterTransition>;
  activeId: string | null;
  notify: NotifyStatus;
  choose: (next: CharacterCollection, replace?: boolean) => void;
  /** Returns false when the player keeps an invalid JSON draft open. */
  closeDrafts: () => boolean;
  syncLinkedFile: (draft: SheetData) => Promise<unknown>;
  /** The current sheet could not be saved: the recovery message takes over. */
  onSaveFailed: () => void;
}

/** Changes to the collection. Each one saves the current sheet first, and gives up if it cannot. */
export function useRosterOperations({
  roster, sheet, transition, activeId, notify, choose, closeDrafts, syncLinkedFile, onSaveFailed,
}: RosterOperationsOptions) {
  const { collection, change } = roster;
  const { flush, getBase, getDraft } = sheet;

  const run = async (operation: () => void | Promise<void>) => {
    if (transition.isRunning() || !closeDrafts()) return false;
    return transition.track(async () => {
      try {
        if (await flush()) {
          await syncLinkedFile(getDraft());
          await operation();
          return true;
        }
        onSaveFailed();
      } catch (error) {
        notify(t(error instanceof CollectionConflict ? 'collectionChanged' : 'collectionOperationFailed'), 'error');
      }
      return false;
    });
  };

  // Toolbar and roster actions already guard their own transitions.
  const blocker = useBlocker(({ currentLocation, nextLocation, historyAction }) => (
    historyAction === 'POP' && Boolean(activeId) && currentLocation.pathname !== nextLocation.pathname
  ));
  const resumeHistoryNavigation = useEffectEvent(async () => {
    if (blocker.state !== 'blocked') return;
    if (!(await run(blocker.proceed))) blocker.reset();
  });
  useEffect(() => {
    resumeHistoryNavigation();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Effect Events are not dependencies
  }, [blocker]);

  const select = (id: string) => {
    if (id === activeId) return;
    run(async () => {
      choose(await change((current) => {
        if (!current.characters[id]) throw new CollectionConflict();
        return { ...current, activeCharacterId: id };
      }));
    });
  };

  const add = (data: SheetData, { imported = false } = {}) => run(async () => {
    choose(await change((current) => addCharacter(current, structuredClone(data))));
    if (imported) notify(t('fileLoaded'), 'success');
  });

  const remove = () => run(async () => {
    const base = getBase();
    if (!activeId || !confirmAction(t('deleteCharacterPrompt', { name: characterName(getDraft()) }))) return;
    const next = await change((current) => {
      if (current.generation !== collection.generation || !sameJson(current.characters[activeId], base)) throw new CollectionConflict();
      return removeCharacter({ ...current, activeCharacterId: activeId }, activeId);
    });
    choose(next, true);
  });

  /** Resolves to whether the backup was imported. */
  const importCollection = async (incoming: CharacterCollection, replaceAll: boolean) => {
    let imported = false;
    await run(async () => {
      if (replaceAll && !confirmAction(t('replaceCharactersPrompt'))) return;
      const base = getBase();
      const expected = { ...collection.characters };
      if (base) expected[base.id] = base;
      choose(await change((current) => {
        if (replaceAll) {
          if (current.generation !== collection.generation || !sameJson(expected, current.characters)) throw new CollectionConflict();
          return { ...incoming, generation: crypto.randomUUID() };
        }
        const keepSelection = activeId && current.characters[activeId];
        return mergeCharacters(keepSelection ? { ...current, activeCharacterId: activeId } : current, incoming);
      }));
      notify(t('collectionImportDone'), 'success');
      imported = true;
    });
    return imported;
  };

  /** The collection to back up, with the latest edits of the current sheet. */
  const getSavedCollection = async () => {
    if (!(await flush())) return null;
    try {
      const latest = await change((current) => current);
      return activeId && latest.characters[activeId] ? { ...latest, activeCharacterId: activeId } : latest;
    } catch {
      notify(t('collectionOperationFailed'), 'error');
      return null;
    }
  };

  return {
    select, add, remove, importCollection, getSavedCollection,
  };
}
