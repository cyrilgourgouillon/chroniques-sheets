import {
  useCallback, useEffect, useEffectEvent, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState,
  type Ref,
} from 'react';
import { useBlocker, useNavigate } from 'react-router';
import { useCharacterSheet } from '@/features/character';
import { CombatSummary } from '@/features/combat';
import { DiceFlash, DiceProvider, DiceTray } from '@/features/dice';
import { readDiceMotion, readDiceSize } from '@/features/dice/model/diceMotion';
import { QuickTour, SheetNav } from '@/features/navigation';
import { AppearancePanel } from '@/features/appearance';
import { QuickReferencePanel } from '@/features/quick-reference';
import { SheetSearch } from '@/features/search';
import { ShortcutsHelp } from '@/features/shortcuts';
import { SettingsModal } from '@/features/settings';
import { SheetHistoryModal } from '@/features/history';
import { useLinkedFile, useSheetFile } from '@/features/file-actions';
import {
  addCharacter, characterFileScope, CollectionConflict, downloadSheet, mergeCharacters, parseIndividualFile,
  removeCharacter, sameJson, saveCharacter, type CharacterCollection, type CharacterEntry,
} from '@/shared/sheet/model';
import type { NotifyStatus } from '@/shared/types/status';
import { foldField, SECTIONS, sectionAnchor } from '@/shared/sheet/sections';
import type { TileId } from '@/shared/sheet/tileLayout';
import type { SheetData } from '@/shared/sheet/types';
import Modal from '@/shared/ui/common/Modal';
import SheetProvider from '@/shared/sheet/SheetProvider';
import { t } from '@/shared/i18n';
import Toolbar from './Toolbar';
import JsonDrawer from './JsonDrawer';
import CharacterSheet from './CharacterSheet';
import SaveRecovery from './SaveRecovery';
import { characterName, RosterLauncher } from './CharacterRoster';
import { characterPath } from './characterRoutes';
import type { useCharacterCollection } from './hooks/useCharacterCollection';
import { useAppKeyboardShortcuts } from './hooks/useAppKeyboardShortcuts';
import './EmptyRoster.css';

// eslint-disable-next-line no-alert -- use the native confirmation for destructive operations
const confirmAction = (message: string) => window.confirm(message);

const getPastedJsonStatus = (isValid: boolean | null) => {
  if (isValid === null) return { validity: 'empty', message: t('pasteCharacterJsonPending') };
  if (isValid) return { validity: 'valid', message: t('pasteCharacterJsonValid') };
  return { validity: 'invalid', message: t('pasteCharacterJsonInvalid') };
};

export interface RosterActions {
  select: (id: string) => void;
  create: () => void;
  import: () => void;
  paste: () => void;
  duplicate: () => void;
  remove: () => void;
}

interface CharacterWorkspaceProps {
  roster: ReturnType<typeof useCharacterCollection>;
  rosterOpen: boolean;
  onOpenRoster: () => void;
  onRosterDraftChange: (draft: SheetData) => void;
  rosterActionsRef: Ref<RosterActions>;
  notify: NotifyStatus;
  activeId: string | null;
  showCombatSummary: boolean;
  choose: (next: CharacterCollection, replace?: boolean) => void;
  firstCharacterTourPromptOpen: boolean;
  onDismissFirstCharacterTourPrompt: () => void;
}

export default function CharacterWorkspace({
  roster, rosterOpen, onOpenRoster, onRosterDraftChange, rosterActionsRef,
  notify, activeId, showCombatSummary, choose, firstCharacterTourPromptOpen,
  onDismissFirstCharacterTourPrompt,
}: CharacterWorkspaceProps) {
  const { collection, change } = roster;
  const navigate = useNavigate();
  const entry = activeId ? collection.characters[activeId] ?? null : null;
  const emptyRoster = !activeId && Object.keys(collection.characters).length === 0;
  const transition = useRef(false);
  const editing = useCallback(() => !transition.current, []);
  const currentCollection = useRef(collection);
  currentCollection.current = collection;
  const onMissing = useCallback(() => choose(currentCollection.current, true), [choose]);
  const save = useCallback(async (base: CharacterEntry, data: CharacterEntry['data'], generation?: string) => {
    const next = await change((latest) => saveCharacter(latest, base, data, generation));
    return next.characters[base.id];
  }, [change]);
  const [incoming, setIncoming] = useState<CharacterCollection | null>(null);
  const [pasteCharacterOpen, setPasteCharacterOpen] = useState(false);
  const [pastedCharacterJson, setPastedCharacterJson] = useState('');
  const [pasteCharacterError, setPasteCharacterError] = useState('');
  const pastedJsonIsValid = useMemo(() => {
    if (!pastedCharacterJson.trim()) return null;
    try {
      parseIndividualFile(pastedCharacterJson);
      return true;
    } catch {
      return false;
    }
  }, [pastedCharacterJson]);
  const pastedJsonStatus = getPastedJsonStatus(pastedJsonIsValid);
  const [busy, setBusy] = useState(false);
  const [toolbarHidden, setToolbarHidden] = useState(false);
  const [activeTool, setActiveTool] = useState(null);
  const diceSettingsOpen = activeTool === 'dice-settings';
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [mobileToolsSelected, setMobileToolsSelected] = useState(false);
  const mobileToolsOpen = mobileToolsSelected || ['appearance', 'quick-reference'].includes(activeTool);
  const closeMobileTools = () => {
    setMobileToolsSelected(false);
    if (mobileToolsOpen) setActiveTool(null);
  };
  const toggleMobileTools = (keyboardActivation: boolean) => {
    setActiveTool(null);
    setMobileToolsSelected(!mobileToolsOpen);
    if (!mobileToolsOpen && keyboardActivation) {
      window.requestAnimationFrame(() => {
        document.querySelector<HTMLButtonElement>('#sheet-tool-options button')?.focus({ preventScroll: true });
      });
    }
  };
  useEffect(() => {
    if (!mobileToolsSelected || activeTool || showShortcuts) return undefined;
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const toggle = document.getElementById('sheet-mobile-tools-toggle');
      if (!toggle?.getClientRects().length) return;
      event.preventDefault();
      event.stopPropagation();
      setMobileToolsSelected(false);
      toggle.focus({ preventScroll: true });
    };
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (event.target instanceof Element && !event.target.closest('#sheet-tools')) setMobileToolsSelected(false);
    };
    document.addEventListener('keydown', closeWithEscape);
    document.addEventListener('pointerdown', closeOnOutsidePress);
    return () => {
      document.removeEventListener('keydown', closeWithEscape);
      document.removeEventListener('pointerdown', closeOnOutsidePress);
    };
  }, [mobileToolsSelected, activeTool, showShortcuts]);
  const [quickTourOpen, setQuickTourOpen] = useState(false);
  const [jsonDrawerOpen, setJsonDrawerOpen] = useState(false);
  const closeDrawer = useRef<(() => boolean) | null>(null);
  const [searchRequest, setSearchRequest] = useState({ id: 0, query: '' });
  const [restRequest, setRestRequest] = useState({ id: 0, rest: null });
  const [navigationRequest, setNavigationRequest] = useState<{ section: TileId | null } | null>(null);
  const [sectionRevealRequest, setSectionRevealRequest] = useState({ id: 0, section: null });
  const toggleTool = (tool) => {
    if (tool === 'dice') setMobileToolsSelected(false);
    setActiveTool((current) => (current === tool ? null : tool));
  };
  const openQuickTour = () => {
    setActiveTool(null);
    setShowShortcuts(false);
    setQuickTourOpen(true);
  };
  const requestSearchQuery = (query) => setSearchRequest((current) => ({ id: current.id + 1, query }));
  const requestRest = (rest) => setRestRequest((current) => ({ id: current.id + 1, rest }));
  const requestSectionReveal = (section) => setSectionRevealRequest((current) => ({ id: current.id + 1, section }));
  const focusSectionNavigation = () => {
    setMobileToolsSelected(false);
    setActiveTool(null);
    setNavigationRequest({ section: null });
  };
  const openTool = (tool) => {
    if (tool === 'sections') {
      focusSectionNavigation();
    } else if (tool === 'shortcuts') {
      setActiveTool(null);
      setShowShortcuts(true);
    } else if (['file', 'dice', 'quick-reference', 'appearance', 'settings', 'history'].includes(tool)) {
      if (tool === 'dice') setMobileToolsSelected(false);
      setShowShortcuts(false);
      setActiveTool(tool);
    }
  };
  useAppKeyboardShortcuts({
    activeTool,
    setActiveTool,
    showCombatSummary,
    showShortcuts,
    setShowShortcuts,
    toggleTool,
    requestSearchQuery,
    focusSectionNavigation,
    enabled: Boolean(activeId) && !busy && !incoming && !rosterOpen && !quickTourOpen && !diceSettingsOpen,
  });
  const {
    data, getDraft, getBase, update, apply, theme, replace, actionHistory, rollback,
    saveState, revision, flush, discardDraft,
  } = useCharacterSheet({
    entry, generation: collection.generation, save, notify, editing, onMissing,
  });

  const jumpToSection = (id: string) => {
    const section = SECTIONS.find((item) => item.id === id);
    if (!section || !document.getElementById(sectionAnchor(id))) return;
    const field = foldField(id);
    if (section.foldable !== false && data[field] === 'true') update(field, 'false');
    setMobileToolsSelected(false);
    setActiveTool(null);
    setNavigationRequest({ section: section.id });
  };

  useEffect(() => {
    if (!navigationRequest) return undefined;
    const frame = window.requestAnimationFrame(() => {
      if (navigationRequest.section) {
        const panel = document.getElementById(sectionAnchor(navigationRequest.section));
        panel?.focus({ preventScroll: true });
        panel?.scrollIntoView({ block: 'start' });
      } else {
        const nav = document.getElementById('sheet-navigation');
        const shortcuts = Array.from(nav?.querySelectorAll<HTMLElement>(
          '[aria-current="location"], #sheet-mobile-sections-toggle, button[aria-controls^="section-"]',
        ) ?? []).filter((button) => button.getClientRects().length);
        const shortcut = shortcuts.find((button) => button.hasAttribute('aria-current'))
          ?? shortcuts.find((button) => button.id === 'sheet-mobile-sections-toggle')
          ?? shortcuts[0];
        shortcut?.focus();
      }
      setNavigationRequest(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [navigationRequest]);

  useLayoutEffect(() => {
    if (rosterOpen) onRosterDraftChange(data);
  }, [data, onRosterDraftChange, rosterOpen]);

  const linkedFile = useLinkedFile({
    data,
    savedData: entry?.data,
    onLoad: replace,
    notify,
    characterId: entry && !roster.error ? characterFileScope(collection, entry) ?? entry.id : null,
    otherScopes: () => Object.values(currentCollection.current.characters)
      .filter((character) => character.id !== activeId)
      .map((character) => characterFileScope(currentCollection.current, character)),
    legacyOwner: activeId !== null && activeId === collection.legacyLinkedCharacterId,
  });

  const run = async (operation: () => void | Promise<void>) => {
    if (transition.current || closeDrawer.current?.() === false) return false;
    transition.current = true;
    setBusy(true);
    try {
      if (await flush()) {
        await linkedFile.sync(getDraft());
        await operation();
        return true;
      }
      setActiveTool(null);
      setIncoming(null);
    } catch (error) {
      notify(t(error instanceof CollectionConflict ? 'collectionChanged' : 'collectionOperationFailed'), 'error');
    } finally {
      transition.current = false;
      setBusy(false);
    }
    return false;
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

  const toggleCombatSummary = () => {
    if (closeDrawer.current?.() !== false) navigate(characterPath(activeId, collection.routeAliases, !showCombatSummary));
  };

  const select = (id: string) => {
    if (id === activeId) return;
    run(async () => {
      const next = await change((current) => {
        if (!current.characters[id]) throw new CollectionConflict();
        return { ...current, activeCharacterId: id };
      });
      choose(next);
    });
  };

  const add = (sheet: CharacterEntry['data'], imported = false) => run(async () => {
    const next = await change((current) => addCharacter(current, structuredClone(sheet)));
    choose(next);
    if (imported) notify(t('fileLoaded'), 'success');
  });

  const openPasteCharacter = () => {
    setPastedCharacterJson('');
    setPasteCharacterError('');
    setPasteCharacterOpen(true);
  };

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setPasteCharacterError(t('clipboardEmpty'));
        return;
      }
      setPastedCharacterJson(text);
      setPasteCharacterError('');
    } catch {
      setPasteCharacterError(t('clipboardReadFailed'));
    }
  };

  const submitPastedCharacter = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const sheet = parseIndividualFile(pastedCharacterJson);
      if (await add(sheet, true)) setPasteCharacterOpen(false);
    } catch {
      setPasteCharacterError(t('invalidPastedCharacterJson'));
    }
  };

  const remove = () => run(async () => {
    const base = getBase();
    if (!confirmAction(t('deleteCharacterPrompt', { name: characterName(getDraft()) }))) return;
    const next = await change((current) => {
      if (current.generation !== collection.generation || !sameJson(current.characters[activeId], base)) throw new CollectionConflict();
      return removeCharacter({ ...current, activeCharacterId: activeId }, activeId);
    });
    choose(next, true);
  });

  const importCollection = (replaceAll: boolean) => run(async () => {
    if (!incoming || (replaceAll && !confirmAction(t('replaceCharactersPrompt')))) return;
    const base = getBase();
    const expected = { ...collection.characters };
    if (base) expected[base.id] = base;
    const next = await change((current) => {
      if (replaceAll) {
        if (current.generation !== collection.generation || !sameJson(expected, current.characters)) throw new CollectionConflict();
        return { ...incoming, generation: crypto.randomUUID() };
      }
      const keepSelection = activeId && current.characters[activeId];
      return mergeCharacters(keepSelection ? { ...current, activeCharacterId: activeId } : current, incoming);
    });
    choose(next);
    setIncoming(null);
    notify(t('collectionImportDone'), 'success');
  });

  const {
    inputRef, openPicker, importFile, exportFile, exportAll,
  } = useSheetFile({
    getDraft,
    onImport: (sheet) => { add(sheet, true); },
    onCollectionFile: (backup) => { setActiveTool(null); setIncoming(backup); },
    getCollection: async () => {
      if (!(await flush())) return null;
      try {
        const latest = await change((current) => current);
        return activeId && latest.characters[activeId] ? { ...latest, activeCharacterId: activeId } : latest;
      } catch {
        notify(t('collectionOperationFailed'), 'error');
        return null;
      }
    },
    notify,
  });

  useImperativeHandle(rosterActionsRef, () => ({
    select,
    create: () => { add({}); },
    import: () => { if (!transition.current) openPicker('character'); },
    paste: openPasteCharacter,
    duplicate: () => { add(getDraft()); },
    remove,
  }));

  useEffect(() => {
    if (data.reduce_motion === 'true') {
      document.documentElement.dataset.reduceMotion = 'true';
    } else {
      delete document.documentElement.dataset.reduceMotion;
    }
  }, [data.reduce_motion]);

  useEffect(() => {
    if (showCombatSummary) window.scrollTo(0, 0);
  }, [showCombatSummary]);

  useEffect(() => {
    let previousY = window.scrollY;
    const handleScroll = () => {
      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - previousY;

      if (currentY <= 8) {
        setToolbarHidden(false);
      } else if (Math.abs(delta) >= 6) {
        const toolbar = document.getElementById('toolbar');
        if (delta < 0 || !toolbar?.contains(document.activeElement)) {
          setToolbarHidden(delta > 0);
        }
      }

      if (Math.abs(delta) >= 6 || currentY <= 8) previousY = currentY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <SheetProvider
      data={data}
      update={update}
      apply={apply}
      actionHistory={actionHistory}
      rollback={rollback}
    >
      <DiceProvider>
        <main
          data-theme={theme}
          aria-busy={busy || undefined}
          inert={busy}
          data-view={showCombatSummary ? 'combat-summary' : 'sheet'}
          data-mobile-tools={mobileToolsOpen || undefined}
          data-empty-roster={emptyRoster || undefined}
          data-toolbar-hidden={toolbarHidden ? 'true' : undefined}
          data-json-drawer-open={jsonDrawerOpen ? 'true' : undefined}
          data-quick-tour={quickTourOpen ? 'true' : undefined}
        >
          <Toolbar
            hasCharacter={Boolean(activeId)}
            roster={(
              <RosterLauncher
                activeId={entry?.id ?? null}
                data={data}
                isOpen={rosterOpen}
                onOpen={() => { setActiveTool(null); onOpenRoster(); }}
              />
            )}
            onOpenSettings={() => setActiveTool('settings')}
            onOpenHistory={() => setActiveTool('history')}
            onToggleCombatSummary={toggleCombatSummary}
            combatSummaryOpen={showCombatSummary}
            fileActions={!showCombatSummary ? {
              open: activeTool === 'file',
              onToggle: () => toggleTool('file'),
              onLoad: openPicker,
              onSave: (kind: string) => (kind === 'character' ? exportFile() : exportAll()),
              hasCharacter: Boolean(entry),
              onPasteCharacter: openPasteCharacter,
              onOpenJson: () => { setActiveTool(null); setJsonDrawerOpen(true); },
              linkedFile,
            } : null}
          />
          {jsonDrawerOpen && <JsonDrawer data={data} onApply={replace} closeRef={closeDrawer} onClose={() => setJsonDrawerOpen(false)} />}
          {emptyRoster && (
            <section className="empty-roster" id="empty-roster" aria-labelledby="empty-roster-title">
              <span className="empty-roster-mark" aria-hidden="true">✦</span>
              <h2 id="empty-roster-title">{t('emptyCharacters')}</h2>
              <p>{t('emptyRosterHelp')}</p>
              <div className="empty-roster-actions">
                <button type="button" className="sheet-button empty-roster-create" onClick={() => { add({}); }}>
                  <span aria-hidden="true">＋</span>
                  {t('newCharacter')}
                </button>
                <button type="button" className="sheet-button" onClick={() => openPicker('character')}>
                  <span aria-hidden="true">↑</span>
                  {t('importCharacter')}
                </button>
                <button type="button" className="sheet-button empty-roster-paste" onClick={openPasteCharacter}>
                  <span aria-hidden="true">{'{}'}</span>
                  {t('pasteCharacterJson')}
                </button>
              </div>
            </section>
          )}
          {activeId && (
          <>
            <div className={showCombatSummary ? undefined : 'sheet-workspace'}>
              <div className="sheet-rail">
                {!showCombatSummary && (
                  <SheetNav
                    key={revision}
                    onJump={jumpToSection}
                    mobileToolsOpen={mobileToolsOpen || activeTool === 'dice'}
                    onShowMobileSections={() => {
                      closeMobileTools();
                      if (activeTool === 'dice') setActiveTool(null);
                    }}
                  />
                )}
                <div id="sheet-tools" className="sheet-tools" role="group" aria-label={t('characterSheetTools')}>
                  <div className="sheet-tool-actions">
                    <DiceTray
                      open={activeTool === 'dice' || diceSettingsOpen}
                      onToggle={() => toggleTool('dice')}
                      onOpenSettings={() => setActiveTool('dice-settings')}
                    />
                    {!showCombatSummary && (
                      <>
                        <button
                          type="button"
                          id="sheet-mobile-tools-toggle"
                          className="sheet-nav-link sheet-mobile-tools-toggle"
                          aria-expanded={mobileToolsOpen}
                          aria-controls="sheet-tool-options"
                          aria-label={t(mobileToolsOpen ? 'hideSheetTools' : 'showSheetTools')}
                          onClick={(event) => toggleMobileTools(event.detail === 0)}
                        >
                          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                            {mobileToolsOpen
                              ? <path d="M6 6l12 12M18 6 6 18" />
                              : <path d="M4 12h.01M12 12h.01M20 12h.01" strokeWidth="3" />}
                          </svg>
                          <span>{t('sheetToolsLabel')}</span>
                        </button>
                        <div id="sheet-tool-options" className="sheet-tool-options">
                          <QuickReferencePanel open={activeTool === 'quick-reference'} onToggle={() => toggleTool('quick-reference')} />
                          <AppearancePanel open={activeTool === 'appearance'} onToggle={() => toggleTool('appearance')} />
                        </div>
                      </>
                    )}
                  </div>
                  {!showCombatSummary && (
                    <div className="sheet-tool-search">
                      <SheetSearch
                        open={activeTool === 'search'}
                        onToggle={() => {
                          setMobileToolsSelected(false);
                          toggleTool('search');
                        }}
                        notify={notify}
                        onOpenTool={openTool}
                        onOpenRest={requestRest}
                        onRevealSection={requestSectionReveal}
                        onJumpToSection={jumpToSection}
                        searchRequest={searchRequest}
                      />
                    </div>
                  )}
                  <div className="sheet-tool-shortcuts">
                    <ShortcutsHelp
                      isOpen={showShortcuts}
                      onToggle={() => {
                        closeMobileTools();
                        setShowShortcuts((current) => !current);
                      }}
                      onClose={() => setShowShortcuts(false)}
                      onStartTour={openQuickTour}
                    />
                  </div>
                </div>
              </div>
              {showCombatSummary ? <CombatSummary key={revision} /> : (
                <CharacterSheet
                  key={revision}
                  onOpenAppearance={() => setActiveTool('appearance')}
                  restRequest={restRequest}
                  sectionRevealRequest={sectionRevealRequest}
                />
              )}
            </div>
            <SettingsModal
              isOpen={activeTool === 'settings' || diceSettingsOpen}
              onClose={() => setActiveTool(diceSettingsOpen ? 'dice' : null)}
              openAtDice={diceSettingsOpen}
              theme={theme}
              onThemeChange={(value) => update('theme', value)}
            />
            <SheetHistoryModal
              isOpen={activeTool === 'history'}
              onClose={() => setActiveTool(null)}
            />
            <DiceFlash
              reduceMotion={data.reduce_motion === 'true'}
              dismissOnClick={data.dismiss_dice_on_click !== 'false'}
              manual={data.manual_dice_throw === 'true'}
              power={readDiceMotion(data.dice_throw_power) / 100}
              spin={readDiceMotion(data.dice_spin_power) / 100}
              size={readDiceSize(data.dice_size) / 100}
            />
            <SaveRecovery
              state={saveState}
              onRetrySave={flush}
              onDownload={() => downloadSheet(getDraft())}
              onDiscard={() => {
                if (confirmAction(t('discardDraftPrompt'))) discardDraft();
              }}
            />
          </>
          )}
          <Modal
            isOpen={Boolean(incoming)}
            onClose={() => { if (!busy) setIncoming(null); }}
            title={t('importCollectionTitle')}
            initialFocus="#merge-characters"
          >
            <div className="roster-actions">
              <button type="button" id="merge-characters" className="sheet-button" disabled={busy} onClick={() => importCollection(false)}>{t('mergeCharactersLabel')}</button>
              <button type="button" className="sheet-button" disabled={busy} onClick={() => importCollection(true)}>{t('replaceCharactersLabel')}</button>
            </div>
          </Modal>
          <Modal
            isOpen={pasteCharacterOpen}
            onClose={() => setPasteCharacterOpen(false)}
            title={t('pasteCharacterJsonTitle')}
            initialFocus="#paste-character-json"
            className="app-modal--paste-character"
          >
            <form className="paste-character-form" onSubmit={submitPastedCharacter}>
              <p id="paste-character-help">{t('pasteCharacterJsonHelp')}</p>
              <div className="paste-character-json-label">
                <label htmlFor="paste-character-json">{t('pasteCharacterJsonLabel')}</label>
                <button
                  type="button"
                  className="sheet-button"
                  disabled={busy}
                  onClick={pasteFromClipboard}
                >
                  {t('pasteFromClipboard')}
                </button>
              </div>
              <textarea
                id="paste-character-json"
                className="ef paste-character-json"
                rows={12}
                value={pastedCharacterJson}
                onChange={(event) => {
                  setPastedCharacterJson(event.target.value);
                  setPasteCharacterError('');
                }}
                aria-invalid={Boolean(pasteCharacterError) || undefined}
                aria-describedby={pasteCharacterError
                  ? 'paste-character-help paste-character-error'
                  : 'paste-character-help'}
                spellCheck={false}
                required
              />
              <p
                className="paste-character-validity"
                role="status"
                data-validity={pastedJsonStatus.validity}
              >
                {`${t('pasteCharacterJsonValidity')}: ${pastedJsonStatus.message}`}
              </p>
              {pasteCharacterError && <p id="paste-character-error" role="alert">{pasteCharacterError}</p>}
              <div className="paste-character-form-actions">
                <button type="submit" className="sheet-button" disabled={busy || !pastedCharacterJson.trim()}>
                  {t('addPastedCharacter')}
                </button>
              </div>
            </form>
          </Modal>
          <input ref={inputRef} type="file" accept=".json" hidden onChange={importFile} />
          <Modal
            id="first-character-tour-prompt"
            isOpen={firstCharacterTourPromptOpen}
            onClose={onDismissFirstCharacterTourPrompt}
            eyebrow={t('quickGuide')}
            title={t('quickTourFirstCharacterTitle')}
            closeLabel={t('closeWindow')}
            className="app-modal--first-character-tour"
          >
            <p>{t('quickTourFirstCharacterPrompt')}</p>
            <div className="quick-tour-invitation-actions">
              <button type="button" className="sheet-button" onClick={onDismissFirstCharacterTourPrompt}>
                {t('quickTourPromptNo')}
              </button>
              <button
                type="button"
                className="sheet-button quick-tour-invitation-yes"
                onClick={() => {
                  onDismissFirstCharacterTourPrompt();
                  openQuickTour();
                }}
              >
                {t('quickTourPromptYes')}
              </button>
            </div>
          </Modal>
          <QuickTour
            isOpen={quickTourOpen}
            onClose={() => setQuickTourOpen(false)}
            showCombatSummary={showCombatSummary}
          />
        </main>
      </DiceProvider>
    </SheetProvider>
  );
}
