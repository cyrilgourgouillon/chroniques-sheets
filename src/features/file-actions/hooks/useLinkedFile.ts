import {
  useCallback, useEffect, useRef, useState,
} from 'react';
import { parseSheet, serializeSheet } from '@/shared/sheet/model';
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
  info: (...args) => console.info(LOG_PREFIX, ...args),
  warn: (...args) => console.warn(LOG_PREFIX, ...args),
  error: (...args) => console.error(LOG_PREFIX, ...args),
};

const formatTime = (timestamp) => new Date(timestamp).toLocaleTimeString();

// eslint-disable-next-line no-alert -- the native dialog is enough for this rare, blocking choice
const askBrowser = (message: string) => window.confirm(message);

/** The sheet holds something worth keeping — an empty or untouched one never conflicts. */
const hasContent = (sheet) => Object.entries(sheet).some(([key, value]) => (
  !['theme', 'textarea_mode', 'reduce_motion'].includes(key) && value !== '' && value !== 'false'
));

const fileApi = {
  canLinkFile, forgetHandle, hasWritePermission, pickSheetFile, readFile, readStoredHandle, storeHandle, writeFile,
};

export type LinkedFileApi = typeof fileApi;

interface UseLinkedFileOptions {
  data: Record<string, unknown>;
  onLoad: (sheet: Record<string, unknown>) => void;
  notify: NotifyStatus;
  /** Injectable for tests; defaults to the File System Access API helpers. */
  api?: Partial<LinkedFileApi>;
}

export function useLinkedFile({
  data, onLoad, notify, api = {},
}: UseLinkedFileOptions) {
  const {
    canLinkFile: canLink, forgetHandle: forget, hasWritePermission: hasPermission,
    pickSheetFile: pickFile, readFile: read, readStoredHandle: readStored, storeHandle: store, writeFile: write,
  } = { ...fileApi, ...api };
  const [handle, setHandle] = useState(null);
  const [status, setStatus] = useState('none');
  const [conflict, setConflict] = useState<LinkedFileConflict | null>(null);
  const conflictRef = useRef<LinkedFileConflict | null>(null);
  const baselineText = useRef(null);
  const loadedSheet = useRef(null);
  const busy = useRef(false);
  const restored = useRef(false);
  const connectionVersion = useRef(0);
  const currentData = useRef(data);
  currentData.current = data;

  const showConflict = useCallback((next: LinkedFileConflict | null) => {
    conflictRef.current = next;
    setConflict(next);
  }, []);

  const load = useCallback(async (target, fileContents, isCurrent: IsCurrent = always) => {
    const { text, modifiedAt } = fileContents || await read(target);
    const sheet = parseSheet(text);
    if (!isCurrent()) return false;
    baselineText.current = text;
    loadedSheet.current = sheet;
    onLoad(sheet);
    log.info(`lu ${target.name}`, {
      champs: Object.keys(sheet).length,
      octets: text.length,
      modifié: formatTime(modifiedAt),
    });
    return true;
  }, [onLoad, read]);

  /**
   * Reads the file on connection. When it disagrees with the sheet in the browser the
   * player chooses which one wins, instead of silently losing the browser edits.
   */
  const loadOrKeepLocal = useCallback(async (target, isCurrent) => {
    const fileContents = await read(target);
    const local = currentData.current;
    const differs = hasContent(local)
      && serializeSheet(parseSheet(fileContents.text)) !== serializeSheet(local);
    if (differs && askBrowser(
      `La fiche du navigateur diffère de ${target.name}.\n\n`
      + `OK : garder la fiche du navigateur et l’écrire dans ${target.name}.\n`
      + `Annuler : charger ${target.name} (les modifications du navigateur seront perdues).`,
    )) {
      if (!isCurrent()) return false;
      baselineText.current = fileContents.text;
      // `data` is not what the file holds: the write effect saves it on connection
      loadedSheet.current = null;
      log.info(`fiche du navigateur conservée, ${target.name} sera réécrit`);
      return true;
    }
    return load(target, fileContents, isCurrent);
  }, [load, read]);

  const connect = useCallback(async (target) => {
    connectionVersion.current += 1;
    const version = connectionVersion.current;
    try {
      if (!(await loadOrKeepLocal(target, () => version === connectionVersion.current))) return false;
    } catch (error) {
      log.error(`lecture de ${target.name} impossible`, error);
      notify(t(`⚠ ${target.name} illisible`), 'error');
      return false;
    }
    showConflict(null);
    setHandle(target);
    setStatus('linked');
    notify(t(`🔗 ${target.name} lié`), 'success');
    log.info(`lié à ${target.name} — vérification toutes les ${POLL_INTERVAL_MS / 1000} s et au focus`);
    return true;
  }, [loadOrKeepLocal, notify, showConflict]);

  /**
   * Reads the file without ever replacing dirty browser data. A real divergence
   * becomes an explicit conflict until the user picks a side.
   */
  const refresh = useCallback(async (target, message, isCurrent: IsCurrent = always) => {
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
      notify(t(`⚠ ${target.name} a changé pendant vos modifications : choisissez quelle version garder`), 'warning');
      return 'conflict';
    }

    log.info(`${target.name} modifié ailleurs`, {
      connu: baselineText.current === null ? 'inconnu' : 'chargé',
      disque: formatTime(fileContents.modifiedAt),
    });
    if (!(await load(target, fileContents, isCurrent))) return 'unchanged';
    showConflict(null);
    notify(message, 'info');
    return 'loaded';
  }, [load, notify, read, showConflict]);

  const keepLocal = useCallback(async () => {
    if (!handle || !conflict) return;
    try {
      const text = serializeSheet(currentData.current);
      await write(handle, text);
      baselineText.current = text;
      loadedSheet.current = currentData.current;
      showConflict(null);
      notify(t(`✓ ${handle.name} remplacé par la fiche du navigateur`), 'success');
    } catch (error) {
      log.error(`écriture de ${handle.name} impossible`, error);
      notify(t(`⚠ Écriture de ${handle.name} impossible`), 'error');
    }
  }, [conflict, handle, notify, showConflict, write]);

  const loadExternal = useCallback(async () => {
    if (!handle || !conflict) return;
    try {
      if (!(await load(handle, { text: conflict.file.text, modifiedAt: Date.now() }))) return;
      showConflict(null);
      notify(t(`↻ ${handle.name} rechargé (modifications locales écartées)`), 'info');
    } catch (error) {
      log.error(`lecture de ${handle.name} impossible`, error);
      notify(t(`⚠ Lecture de ${handle.name} impossible`), 'error');
    }
  }, [conflict, handle, load, notify, showConflict]);

  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    if (!canLink) return;

    readStored()
      .then(async (stored) => {
        if (!stored) {
          log.info('aucun fichier lié');
          return;
        }
        setHandle(stored);
        try {
          if (await hasPermission(stored)) {
            log.info(`permission accordée pour ${stored.name}, restauration du lien`);
            if (!(await connect(stored))) setStatus('reconnect');
          } else {
            log.warn(`permission à renouveler pour ${stored.name}`);
            setStatus('reconnect');
          }
        } catch (error) {
          log.error(`restauration du lien vers ${stored.name} impossible`, error);
          setStatus('reconnect');
          notify(t(`⚠ Reconnexion nécessaire pour ${stored.name}`), 'warning');
        }
      })
      .catch((error) => {
        log.error('lecture du lien mémorisé impossible', error);
        notify(t('⚠ Lecture du lien mémorisé impossible'), 'error');
      });
  }, [connect, notify, readStored, hasPermission, canLink]);

  useEffect(() => {
    if (status !== 'linked' || data === loadedSheet.current || conflict) return undefined;
    const version = connectionVersion.current;
    let timer;
    const writeWhenIdle = async () => {
      if (version !== connectionVersion.current) return;
      if (busy.current) {
        timer = window.setTimeout(writeWhenIdle, 100);
        return;
      }
      busy.current = true;
      try {
        const refreshResult = await refresh(
          handle,
          `↻ ${handle.name} modifié ailleurs, rechargé`,
          () => version === connectionVersion.current,
        );
        if (refreshResult === 'loaded') {
          log.info('modification externe chargée, aucune écriture locale nécessaire');
          return;
        }
        if (refreshResult === 'conflict' || conflictRef.current) return;
        if (version !== connectionVersion.current) return;
        if (baselineText.current !== null && !hasLocalChanges(data, baselineText.current)) return;
        const text = serializeSheet(data);
        await write(handle, text);
        if (version !== connectionVersion.current) return;
        baselineText.current = text;
        loadedSheet.current = data;
        log.info(`écrit ${handle.name}`, { octets: text.length });
      } catch (error) {
        log.error(`écriture de ${handle.name} impossible`, error);
        notify(t(`⚠ Écriture de ${handle.name} impossible`), 'error');
      } finally {
        busy.current = false;
      }
    };
    timer = window.setTimeout(writeWhenIdle, WRITE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [data, status, handle, refresh, notify, conflict, write]);

  useEffect(() => {
    if (status !== 'linked') return undefined;
    const checkFile = async () => {
      if (busy.current || document.visibilityState !== 'visible') return;
      const version = connectionVersion.current;
      busy.current = true;
      try {
        await refresh(handle, `↻ ${handle.name} rechargé`, () => version === connectionVersion.current);
      } catch (error) {
        log.error(`lecture de ${handle.name} impossible`, error);
        notify(t(`⚠ Lecture de ${handle.name} impossible`), 'error');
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
    let picked;
    try {
      picked = await pickFile();
    } catch (error) {
      if (error?.name === 'AbortError') {
        log.info('sélection de fichier annulée');
        return;
      }
      log.error('sélection de fichier impossible', error);
      notify(t('⚠ Sélection du fichier impossible'), 'error');
      return;
    }

    try {
      if (!(await hasPermission(picked, true))) {
        log.warn(`permission d’écriture refusée pour ${picked.name}`);
        notify(t(`⚠ Accès à ${picked.name} refusé`), 'warning');
        return;
      }
      await store(picked);
      if (!(await connect(picked))) {
        await forget();
      }
    } catch (error) {
      log.error(`liaison de ${picked.name} impossible`, error);
      notify(t(`⚠ Liaison de ${picked.name} impossible`), 'error');
    }
  }, [connect, notify, pickFile, hasPermission, store, forget]);

  const reconnect = useCallback(async () => {
    if (!handle) return;
    log.info(`reconnexion à ${handle.name}`);
    try {
      if (!(await hasPermission(handle, true))) {
        log.warn(`permission d’écriture refusée pour ${handle.name}`);
        notify(t(`⚠ Accès à ${handle.name} refusé`), 'warning');
        return;
      }
      await connect(handle);
    } catch (error) {
      log.error(`reconnexion à ${handle.name} impossible`, error);
      notify(t(`⚠ Reconnexion à ${handle.name} impossible`), 'error');
    }
  }, [handle, connect, notify, hasPermission]);

  const unlink = useCallback(async () => {
    try {
      await forget();
      connectionVersion.current += 1;
      log.info(`délié de ${handle?.name || 'la fiche'}`);
      setHandle(null);
      setStatus('none');
      setConflict(null);
      baselineText.current = null;
      loadedSheet.current = null;
      notify(t('Fichier délié'), 'success');
    } catch (error) {
      log.error('suppression du lien mémorisé impossible', error);
      notify(t('⚠ Impossible de délier le fichier'), 'error');
    }
  }, [handle, notify, forget]);

  return {
    available: canLink,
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
