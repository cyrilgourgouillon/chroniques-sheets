import type { SheetData } from '@/shared/sheet/types';
import {
  useCallback, useEffect, useLayoutEffect, useRef, useState,
} from 'react';
import { LINKED_FILE, recordDeeds } from '@/features/collection';
import { isFormerSheetField } from '@/shared/preferences/formerSheetFields';
import { parseSheet, sameJson, serializeSheet } from '@/shared/sheet/model';
import {
  canLinkFile,
  forgetHandle,
  hasWritePermission,
  pickSheetFile,
  readFile,
  readStoredHandle,
  storeHandle,
  writeFile,
} from '@/features/file-actions/api/linkedFile';
import {
  decideLinkedFileSync,
  fileDiffersFromBaseline,
  hasLocalChanges,
  type LinkedFileConflict,
} from '@/features/file-actions/model/linkedFileSync';
import type { NotifyStatus } from '@/shared/types/status';

import { t } from '@/shared/i18n';

type IsCurrent = () => boolean;
const always: IsCurrent = () => true;

const WRITE_DELAY_MS = 300;
const POLL_INTERVAL_MS = 2000;
const LOG_PREFIX = '[fichier lié]';

const log = {
  info: (...args: unknown[]) => console.info(LOG_PREFIX, ...args),
  warn: (...args: unknown[]) => console.warn(LOG_PREFIX, ...args),
  error: (...args: unknown[]) => console.error(LOG_PREFIX, ...args),
};

const formatTime = (timestamp: number) => new Date(timestamp).toLocaleTimeString();

// eslint-disable-next-line no-alert -- the native dialog is enough for this rare, blocking choice
const askBrowser = (message: string) => window.confirm(message);

/** The sheet holds something worth keeping — an empty or untouched one never conflicts. */
const hasContent = (sheet: SheetData) => Object.entries(sheet).some(([key, value]) => (
  !['theme', 'textarea_mode'].includes(key) && !isFormerSheetField(key)
    && value !== '' && value !== 'false'
));

const fileApi = {
  canLinkFile, forgetHandle, hasWritePermission, pickSheetFile, readFile, readStoredHandle, storeHandle, writeFile,
};

export type LinkedFileApi = typeof fileApi;

type LinkStatus = 'none' | 'linked' | 'reconnect';
type FileContents = Awaited<ReturnType<typeof readFile>>;

interface UseLinkedFileOptions {
  data: Record<string, unknown>;
  savedData?: Record<string, unknown>;
  onLoad: (sheet: Record<string, unknown>) => unknown;
  notify: NotifyStatus;
  characterId?: string | null;
  legacyOwner?: boolean;
  otherScopes?: () => (string | undefined)[];
  /** Injectable for tests; defaults to the File System Access API helpers. */
  api?: Partial<LinkedFileApi>;
}

export function useLinkedFile({
  data, savedData = data, onLoad, notify, characterId, legacyOwner = false, otherScopes, api = {},
}: UseLinkedFileOptions) {
  const {
    canLinkFile: supported, forgetHandle: forget, hasWritePermission: hasPermission,
    pickSheetFile: pickFile, readFile: read, readStoredHandle: readStored, storeHandle: store, writeFile: write,
  } = { ...fileApi, ...api };
  const canLink = supported && characterId !== null;
  const scope = legacyOwner ? undefined : characterId ?? undefined;
  const ownerVersion = useRef(0);
  const onLoadRef = useRef(onLoad);
  onLoadRef.current = onLoad;
  const scopesRef = useRef(otherScopes);
  scopesRef.current = otherScopes;
  const [handle, setHandle] = useState<FileSystemFileHandle | null>(null);
  const [status, setStatus] = useState<LinkStatus>('none');
  const [conflict, setConflict] = useState<LinkedFileConflict | null>(null);
  const conflictRef = useRef<LinkedFileConflict | null>(null);
  const baselineText = useRef<string | null>(null);
  const loadedSheet = useRef<Record<string, unknown> | null>(null);
  const busy = useRef(false);
  const connectionVersion = useRef(0);
  const currentData = useRef(data);
  currentData.current = data;

  useLayoutEffect(() => {
    ownerVersion.current += 1;
    setHandle(null);
    setStatus('none');
    setConflict(null);
    conflictRef.current = null;
    baselineText.current = null;
    loadedSheet.current = null;
    return () => {
      ownerVersion.current += 1;
      connectionVersion.current += 1;
    };
  }, [scope, canLink]);

  const showConflict = useCallback((next: LinkedFileConflict | null) => {
    conflictRef.current = next;
    setConflict(next);
  }, []);

  const load = useCallback(async (target: FileSystemFileHandle, fileContents: FileContents | null, isCurrent: IsCurrent = always) => {
    const { text, modifiedAt } = fileContents || await read(target);
    const sheet = parseSheet(text);
    if (!isCurrent() || onLoadRef.current(sheet) === false) return false;
    baselineText.current = text;
    loadedSheet.current = sheet;
    log.info(`lu ${target.name}`, {
      champs: Object.keys(sheet).length,
      octets: text.length,
      modifié: formatTime(modifiedAt),
    });
    return true;
  }, [read]);

  /**
   * Reads the file on connection. When it disagrees with the sheet in the browser the
   * player chooses which one wins, instead of silently losing the browser edits.
   */
  const connect = useCallback(async (target: FileSystemFileHandle, remembered = false) => {
    connectionVersion.current += 1;
    const version = connectionVersion.current;
    const isCurrent = () => version === connectionVersion.current;
    let fileConflict: LinkedFileConflict | null = null;
    try {
      const contents = await read(target);
      if (!isCurrent()) return false;
      const local = currentData.current;
      const differs = serializeSheet(parseSheet(contents.text)) !== serializeSheet(local);

      if (differs && remembered && characterId !== undefined) {
        // There is no common baseline after a reload or a switch. Keep both versions.
        fileConflict = { fileName: target.name, file: { fileName: target.name, text: contents.text } };
      } else if (differs && hasContent(local) && askBrowser(t('linkDifferentSheetPrompt', { name: target.name }))) {
        baselineText.current = contents.text;
        loadedSheet.current = null;
      } else if (!(await load(target, contents, isCurrent))) return false;
    } catch (error) {
      if (!isCurrent()) return false;
      log.error(`lecture de ${target.name} impossible`, error);
      notify(t('unreadableFile', { name: target.name }), 'error');
      return false;
    }
    if (!isCurrent()) return false;
    showConflict(fileConflict);
    setHandle(target);
    setStatus('linked');
    if (fileConflict) notify(t('linkedFileChanged', { name: target.name }), 'warning');
    else notify(t('fileLinked', { name: target.name }), 'success');
    log.info(`lié à ${target.name} — vérification toutes les ${POLL_INTERVAL_MS / 1000} s et au focus`);
    return true;
  }, [characterId, load, notify, read, showConflict]);

  /**
   * Reads the file without ever replacing dirty browser data. A real divergence
   * becomes an explicit conflict until the user picks a side.
   */
  const refresh = useCallback(async (target: FileSystemFileHandle, message: string, isCurrent: IsCurrent = always) => {
    if (conflictRef.current) return 'conflict';
    const fileContents = await read(target);
    if (!isCurrent()) return 'unchanged';
    if (baselineText.current !== null
      && !fileDiffersFromBaseline(fileContents.text, baselineText.current)) return 'unchanged';

    const decision = decideLinkedFileSync({
      local: currentData.current,
      fileText: fileContents.text,
      baselineText: baselineText.current,
      fileName: target.name,
    });
    if (decision.kind === 'unchanged') return 'unchanged';
    if (decision.kind === 'conflict') {
      log.warn('conflit : le fichier et la fiche du navigateur ont tous deux changé');
      showConflict(decision.conflict);
      notify(t('linkedFileChanged', { name: target.name }), 'warning');
      return 'conflict';
    }

    log.info(`${target.name} modifié ailleurs`, {
      connu: baselineText.current === null ? 'inconnu' : 'chargé',
      disque: formatTime(fileContents.modifiedAt),
    });
    if (!(await load(target, fileContents, isCurrent))) return 'blocked';
    showConflict(null);
    notify(message, 'info');
    return 'loaded';
  }, [load, notify, read, showConflict]);

  const keepLocal = useCallback(async () => {
    if (!handle || !conflict) return;
    const owner = ownerVersion.current;
    try {
      const snapshot = currentData.current;
      const text = serializeSheet(snapshot);
      await write(handle, text);
      if (owner !== ownerVersion.current) return;
      baselineText.current = text;
      loadedSheet.current = snapshot;
      showConflict(null);
      notify(t('fileReplaced', { name: handle.name }), 'success');
    } catch (error) {
      log.error(`écriture de ${handle.name} impossible`, error);
      notify(t('fileWriteFailed', { name: handle.name }), 'error');
    }
  }, [conflict, handle, notify, showConflict, write]);

  const loadExternal = useCallback(async () => {
    if (!handle || !conflict) return;
    try {
      if (!(await load(handle, { text: conflict.file.text, modifiedAt: Date.now() }))) return;
      showConflict(null);
      notify(t('fileReloaded', { name: handle.name }), 'info');
    } catch (error) {
      log.error(`lecture de ${handle.name} impossible`, error);
      notify(t('fileReadFailed', { name: handle.name }), 'error');
    }
  }, [conflict, handle, load, notify, showConflict]);

  useEffect(() => {
    if (!canLink) return undefined;
    let cancelled = false;

    readStored(scope)
      .then(async (stored) => {
        if (cancelled) return;
        if (!stored) {
          log.info('aucun fichier lié');
          return;
        }
        setHandle(stored);
        try {
          const permission = await hasPermission(stored);
          if (cancelled) return;
          if (permission) {
            log.info(`permission accordée pour ${stored.name}, restauration du lien`);
            if (!(await connect(stored, true)) && !cancelled) setStatus('reconnect');
          } else {
            log.warn(`permission à renouveler pour ${stored.name}`);
            setStatus('reconnect');
          }
        } catch (error) {
          if (cancelled) return;
          log.error(`restauration du lien vers ${stored.name} impossible`, error);
          setStatus('reconnect');
          notify(t('reconnectRequired', { name: stored.name }), 'warning');
        }
      })
      .catch((error) => {
        if (cancelled) return;
        log.error('lecture du lien mémorisé impossible', error);
        notify(t('couldNotReadTheSavedLink'), 'error');
      });
    return () => { cancelled = true; };
  }, [connect, notify, readStored, hasPermission, canLink, scope]);

  const sync = useCallback(async (snapshot: Record<string, unknown>) => {
    if (status !== 'linked' || !handle || snapshot === loadedSheet.current || conflictRef.current
      || busy.current || !sameJson(snapshot, currentData.current)) return;
    const version = connectionVersion.current;
    const isCurrent = () => version === connectionVersion.current;
    busy.current = true;
    try {
      const refreshed = await refresh(handle, t('linkedFileReloadedExternally', { name: handle.name }), isCurrent);
      if (refreshed !== 'unchanged' || !isCurrent() || conflictRef.current
        || !sameJson(snapshot, currentData.current)) return;
      if (baselineText.current !== null && !hasLocalChanges(snapshot, baselineText.current)) return;
      const text = serializeSheet(snapshot);
      await write(handle, text);
      if (!isCurrent()) return;
      baselineText.current = text;
      loadedSheet.current = snapshot;
      log.info(`écrit ${handle.name}`, { octets: text.length });
    } catch (error) {
      if (isCurrent()) {
        log.error(`écriture de ${handle.name} impossible`, error);
        notify(t('fileWriteFailed', { name: handle.name }), 'error');
      }
    } finally {
      busy.current = false;
    }
  }, [status, handle, refresh, notify, write]);

  useEffect(() => {
    if (status !== 'linked' || savedData === loadedSheet.current || conflict) return undefined;
    const version = connectionVersion.current;
    let timer: number | undefined;
    const writeWhenIdle = () => {
      if (version !== connectionVersion.current) return;
      if (busy.current) timer = window.setTimeout(writeWhenIdle, 100);
      else sync(savedData);
    };
    timer = window.setTimeout(writeWhenIdle, WRITE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [savedData, status, conflict, sync]);

  useEffect(() => {
    if (status !== 'linked' || !handle) return undefined;
    const checkFile = async () => {
      if (busy.current || document.visibilityState !== 'visible') return;
      const version = connectionVersion.current;
      busy.current = true;
      try {
        await refresh(handle, t('linkedFileReloaded', { name: handle.name }), () => version === connectionVersion.current);
      } catch (error) {
        log.error(`lecture de ${handle.name} impossible`, error);
        notify(t('fileReadFailed', { name: handle.name }), 'error');
      } finally {
        busy.current = false;
      }
    };
    const interval = window.setInterval(checkFile, POLL_INTERVAL_MS);
    window.addEventListener('focus', checkFile);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', checkFile);
    };
  }, [status, handle, refresh, notify]);

  const link = useCallback(async () => {
    const owner = ownerVersion.current;
    const isCurrent = () => owner === ownerVersion.current;
    let picked: FileSystemFileHandle;
    try {
      picked = await pickFile();
    } catch (error) {
      if (error instanceof Object && 'name' in error && error.name === 'AbortError') {
        log.info('sélection de fichier annulée');
        return;
      }
      log.error('sélection de fichier impossible', error);
      notify(t('couldNotSelectTheFile'), 'error');
      return;
    }

    if (!isCurrent()) return;
    try {
      if (!(await hasPermission(picked, true))) {
        log.warn(`permission d’écriture refusée pour ${picked.name}`);
        notify(t('fileAccessDenied', { name: picked.name }), 'warning');
        return;
      }
      const claim = async () => {
        if (!isCurrent()) return false;
        if (scopesRef.current && typeof picked.isSameEntry === 'function') {
          const handles = await Promise.all(scopesRef.current().map((other) => readStored(other)));
          const matches = await Promise.all(handles.map((other) => other && picked.isSameEntry(other)));
          if (!isCurrent()) return false;
          if (matches.some(Boolean)) {
            notify(t('fileLinkedElsewhere'), 'warning');
            return false;
          }
        }
        await store(picked, scope);
        return true;
      };
      const claimed = navigator.locks ? await navigator.locks.request('perso_linked_files', claim) : await claim();
      if (!claimed || !isCurrent()) return;
      if (await connect(picked)) recordDeeds(LINKED_FILE);
      else if (isCurrent()) await forget(scope);
    } catch (error) {
      log.error(`liaison de ${picked.name} impossible`, error);
      notify(t('fileLinkFailed', { name: picked.name }), 'error');
    }
  }, [connect, notify, pickFile, hasPermission, store, forget, readStored, scope]);

  const reconnect = useCallback(async () => {
    if (!handle) return;
    const owner = ownerVersion.current;
    log.info(`reconnexion à ${handle.name}`);
    try {
      if (!(await hasPermission(handle, true))) {
        log.warn(`permission d’écriture refusée pour ${handle.name}`);
        notify(t('fileAccessDenied', { name: handle.name }), 'warning');
        return;
      }
      if (owner === ownerVersion.current) await connect(handle, true);
    } catch (error) {
      log.error(`reconnexion à ${handle.name} impossible`, error);
      notify(t('reconnectFailed', { name: handle.name }), 'error');
    }
  }, [handle, connect, notify, hasPermission]);

  const unlink = useCallback(async () => {
    const owner = ownerVersion.current;
    try {
      await forget(scope);
      if (owner !== ownerVersion.current) return;
      connectionVersion.current += 1;
      log.info(`délié de ${handle?.name || 'la fiche'}`);
      setHandle(null);
      setStatus('none');
      setConflict(null);
      baselineText.current = null;
      loadedSheet.current = null;
      notify(t('fileUnlinked'), 'success');
    } catch (error) {
      log.error('suppression du lien mémorisé impossible', error);
      notify(t('couldNotUnlinkTheFile'), 'error');
    }
  }, [handle, notify, forget, scope]);

  return {
    available: canLink,
    sync,
    status,
    fileName: handle?.name,
    conflict,
    keepLocal,
    loadExternal,
    link,
    reconnect,
    unlink,
  };
}
