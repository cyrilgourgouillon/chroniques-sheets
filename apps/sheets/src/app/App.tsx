import {
  useCallback, useEffect, useLayoutEffect, useRef, useState,
} from 'react';
import { useLocation, useMatches, useNavigate } from 'react-router';
import {
  addCharacter, clearCharacterDraft, downloadRawFile, downloadSheet, InvalidCollection, recoverCollection,
  type CharacterCollection,
} from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import Icon from '@/shared/ui/common/Icon';
import type { NotifyStatus } from '@/shared/types/status';
import Modal from '@/shared/ui/common/Modal';
import useOverflowTooltip from '@/shared/ui/common/useOverflowTooltip';
import { t, useLanguage } from '@/shared/i18n';
import { useScreenAwake } from '@/shared/hooks/useScreenAwake';
import { usePreferences } from '@/shared/preferences';
import { forgetSessions } from '@/features/session';
import CharacterRoster from './CharacterRoster';
import CharacterWorkspace, { type RosterActions } from './CharacterWorkspace';
import { characterIdFromRoute, characterPath } from './characterRoutes';
import { useCharacterCollection } from './hooks/useCharacterCollection';
import { useStatusMessage } from './hooks/useStatusMessage';
import { confirmAction } from './lib/confirmAction';
import { endOpening } from './lib/opening';
import NotebookNotice from './NotebookNotice';

export default function App() {
  const language = useLanguage();
  useOverflowTooltip();
  const {
    reduceMotion, darkTiles, keepAwake, plainSheet,
  } = usePreferences();
  useScreenAwake(keepAwake);
  const roster = useCharacterCollection();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const route = useMatches().at(-1);
  const { routeAliases } = roster.collection;
  const characterId = characterIdFromRoute(route?.params.characterId, routeAliases);
  const [lastCharacterId, setLastCharacterId] = useState<string | null>(null);
  const [rosterOpen, setRosterOpen] = useState(false);
  const [rosterDraft, setRosterDraft] = useState<SheetData | null>(null);
  const [firstCharacterTourPromptOpen, setFirstCharacterTourPromptOpen] = useState(false);
  const rosterActions = useRef<RosterActions>(null);
  const previousCharacterCount = useRef<number | null>(null);
  const firstCharacterTourPromptHandled = useRef(false);
  // Keep the editor mounted after an external deletion so the draft can be recovered.
  const activeId = characterId
    && (Object.hasOwn(roster.collection.characters, characterId) || characterId === lastCharacterId)
    ? characterId : null;
  if (activeId !== lastCharacterId) {
    setLastCharacterId(activeId);
    setRosterDraft(null);
  }
  const canonicalPath = characterPath(activeId ?? roster.collection.activeCharacterId, routeAliases);
  const choose = useCallback((next: CharacterCollection, replace = false) => {
    const path = characterPath(next.activeCharacterId, next.routeAliases);
    if (path !== pathname) navigate(path, { replace });
  }, [navigate, pathname]);
  const [status, notifyStatus] = useStatusMessage();
  const [notebookNotice, notifyNotebook] = useStatusMessage(10_000);
  const [secretNotice, notifySecret] = useStatusMessage(10_000);
  const notify = useCallback<NotifyStatus>((message, tone, options) => {
    // A routine save or roll message must not erase a rare discovery.
    if (options?.icon === 'notebook') notifyNotebook(message, tone, options);
    else if (options?.icon === 'star') notifySecret(message, tone, options);
    else notifyStatus(message, tone, options);
  }, [notifyNotebook, notifySecret, notifyStatus]);
  const statusRef = useRef<HTMLSpanElement>(null);
  const discoveryNoticesRef = useRef<HTMLDivElement>(null);
  const hasDiscoveryNotice = !plainSheet && Boolean(notebookNotice.message || secretNotice.message);
  const [recoveryFailed, setRecoveryFailed] = useState(false);
  const previousId = useRef<string | null>(null);
  const wasRosterOpen = useRef(false);
  const { error } = roster;
  const journal = error ? null : roster.drafts[0];
  const raw = error instanceof InvalidCollection ? error.raw : null;
  const recoveryMessage = raw === null ? 'collectionOperationFailed' as const : 'collectionRecovery' as const;
  const migrationMessage = error?.cause ? 'migrationFailed' as const : recoveryMessage;

  useEffect(() => {
    if (roster.loading || error) return;

    const characterCount = Object.keys(roster.collection.characters).length;
    if (previousCharacterCount.current === null) {
      previousCharacterCount.current = characterCount;
      firstCharacterTourPromptHandled.current = characterCount > 0
        || Object.keys(roster.collection.routeAliases ?? {}).length > 0;
      return;
    }

    if (previousCharacterCount.current === 0 && characterCount > 0 && !firstCharacterTourPromptHandled.current) {
      firstCharacterTourPromptHandled.current = true;
      setFirstCharacterTourPromptOpen(true);
    }
    previousCharacterCount.current = characterCount;
  }, [error, roster.collection.characters, roster.collection.routeAliases, roster.loading]);

  useEffect(() => {
    if (!roster.loading && !error) forgetSessions(Object.keys(roster.collection.characters));
  }, [error, roster.collection.characters, roster.loading]);

  useEffect(() => {
    if (reduceMotion) document.documentElement.dataset.reduceMotion = 'true';
    else delete document.documentElement.dataset.reduceMotion;
  }, [reduceMotion]);

  // The die that rolls while the app opens hides the page until it wears its theme, which the sheet has seen to just before.
  useEffect(() => { if (!roster.loading) endOpening(); }, [roster.loading]);

  // Before the page is painted: a flash of pale tiles is what one wanted to avoid.
  useLayoutEffect(() => {
    if (darkTiles) document.documentElement.dataset.tiles = 'dark';
    else delete document.documentElement.dataset.tiles;
  }, [darkTiles]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t('appTitle');
  }, [language]);

  useEffect(() => {
    const element = statusRef.current;
    if (!element) return;
    if (element.matches(':popover-open')) element.hidePopover();
    if (status.message) element.showPopover();
  }, [status.message]);

  useEffect(() => {
    const element = discoveryNoticesRef.current;
    if (!element) return;
    if (hasDiscoveryNotice && !element.matches(':popover-open')) element.showPopover();
    if (!hasDiscoveryNotice && element.matches(':popover-open')) element.hidePopover();
  }, [hasDiscoveryNotice]);

  useEffect(() => {
    if (!roster.loading && !error && !journal && pathname !== canonicalPath) {
      navigate(canonicalPath, { replace: true });
    }
  }, [roster.loading, error, journal, canonicalPath, pathname, navigate]);

  useEffect(() => {
    if (roster.loading || error || journal) return;
    const switched = previousId.current !== null && previousId.current !== activeId;
    if (!rosterOpen && (switched || wasRosterOpen.current)) {
      const launcher = document.getElementById('roster-launcher');
      const focusTarget = launcher?.getClientRects().length ? launcher : document.getElementById('toolbar-menu-toggle');
      focusTarget?.focus({ preventScroll: true });
    }
    previousId.current = activeId;
    wasRosterOpen.current = rosterOpen;
  }, [roster.loading, activeId, error, journal, rosterOpen]);

  const closeRoster = () => {
    setRosterOpen(false);
    setRosterDraft(null);
  };

  const recover = async () => {
    if (raw === null || !confirmAction(t('resetCollectionPrompt'))) return;
    try {
      const next = await recoverCollection(raw);
      roster.accept(next);
      choose(next, true);
      setRecoveryFailed(false);
    } catch {
      setRecoveryFailed(true);
    }
  };

  const resolveJournal = async (restore: boolean) => {
    if (!journal) return;
    if (restore && journal.payload) {
      try {
        const { data } = journal.payload;
        const next = await roster.change((current) => addCharacter(current, data));
        choose(next, true);
      } catch {
        setRecoveryFailed(true);
        return;
      }
    } else if (!confirmAction(t('discardDraftPrompt'))) return;
    clearCharacterDraft(journal);
    roster.setDrafts((drafts) => drafts.filter((draft) => draft !== journal));
    setRecoveryFailed(false);
  };

  return (
    <>
      {!roster.loading && (
        <CharacterWorkspace
          key={activeId ?? 'empty'}
          activeId={activeId}
          choose={choose}
          roster={roster}
          rosterOpen={rosterOpen}
          onOpenRoster={() => setRosterOpen(true)}
          onRosterDraftChange={setRosterDraft}
          rosterActionsRef={rosterActions}
          notify={notify}
          firstCharacterTourPromptOpen={firstCharacterTourPromptOpen}
          onDismissFirstCharacterTourPrompt={() => setFirstCharacterTourPromptOpen(false)}
        />
      )}
      {/* Keep the native dialog mounted while the editor switches characters. */}
      <CharacterRoster
        characters={Object.values(roster.collection.characters)}
        activeId={activeId && Object.hasOwn(roster.collection.characters, activeId) ? activeId : null}
        draft={rosterDraft}
        isOpen={rosterOpen}
        onClose={closeRoster}
        onSelect={(id) => rosterActions.current?.select(id)}
        onCreate={() => {
          // Whoever is chosen from the list is looked at behind it. A blank sheet is there to be filled in.
          closeRoster();
          rosterActions.current?.create();
        }}
        onImport={() => rosterActions.current?.import()}
        onPaste={() => rosterActions.current?.paste()}
        onDuplicate={() => rosterActions.current?.duplicate()}
        onDelete={() => rosterActions.current?.remove()}
      />
      <span
        ref={statusRef}
        id="save-status"
        popover="manual"
        data-tone={status.tone}
        data-icon={status.icon}
        className={status.message ? 'show' : undefined}
        role="status"
      >
        {status.icon ? (
          <>
            <Icon name={status.icon} />
            <span>{status.message}</span>
          </>
        ) : status.message}
      </span>
      <div ref={discoveryNoticesRef} id="discovery-notices" popover="manual">
        {secretNotice.message && (
          <div key={secretNotice.message} id="secret-notice" className="discovery-notice" role="status">
            <Icon name="star" />
            <div>
              <strong>{t('secretNoticeTitle')}</strong>
              <p>{secretNotice.message}</p>
            </div>
          </div>
        )}
        {notebookNotice.message && (
          <NotebookNotice
            key={notebookNotice.message}
            message={notebookNotice.message}
            onOpen={() => {
              setRosterOpen(false);
              rosterActions.current?.openNotebook();
            }}
          />
        )}
      </div>
      <Modal
        isOpen={Boolean(error)}
        onClose={() => {}}
        title={raw === null || error?.cause ? t('collectionUnavailable') : t('unreadableSave')}
        eyebrow={t('recovery')}
        className="app-modal--recovery"
        dismissible={false}
      >
        <div className="save-recovery-copy">
          <p>{t(migrationMessage)}</p>
          {recoveryFailed && <p role="alert">{t('collectionOperationFailed')}</p>}
          <div className="save-recovery-actions">
            {raw !== null && (
              <button type="button" className="framed" onClick={() => downloadRawFile(raw, 'fiche-secours.json')}>{t('downloadRawBackup')}</button>
            )}
            <button type="button" className="framed" onClick={roster.retry}>{t('retry')}</button>
            {raw !== null && !error?.cause && (
              <button type="button" className="framed" onClick={recover}>{t('startWithABlankSheet')}</button>
            )}
          </div>
        </div>
      </Modal>
      <Modal
        isOpen={Boolean(journal)}
        onClose={() => {}}
        title={t('archivedDraft')}
        className="app-modal--recovery"
        dismissible={false}
      >
        <div className="save-recovery-copy">
          <p>{t('archivedDraftHelp')}</p>
          {recoveryFailed && <p role="alert">{t('collectionOperationFailed')}</p>}
          <div className="save-recovery-actions">
            {journal && (
              <button
                type="button"
                className="framed"
                onClick={() => {
                  if (journal.payload) downloadSheet(journal.payload.data);
                  else downloadRawFile(journal.raw, 'brouillon-secours.json');
                }}
              >
                {t('exportDraft')}
              </button>
            )}
            {journal?.payload && (
              <button type="button" className="framed" onClick={() => resolveJournal(true)}>{t('restoreDraftCopy')}</button>
            )}
            <button type="button" className="framed" onClick={() => resolveJournal(false)}>{t('discardDraft')}</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
