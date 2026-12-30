import {
  useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref,
} from 'react';
import { useCharacterSheet, useRested } from '@/features/character';
import {
  currentRound, endingText, hasInspiration, nextTurn, startFight, withInspiration,
} from '@/features/character/model';
import {
  CatVisit, DiceGift, hasNews, LastLine, Notebook, useCollection, useHasNotebook,
} from '@/features/collection';
import { TurnTracker } from '@/features/combat';
import { Companions } from '@/features/companions';
import { DiceDock, DiceFlash, DiceProvider } from '@/features/dice';
import { EditDrawer } from '@/features/editing';
import { usePageColumns } from '@/features/layout';
import { castsSpells } from '@/features/magic';
import {
  Chapters, QuickTour, TOURS, type TourId,
} from '@/features/navigation';
import { JsonDrawer } from '@/features/json';
import { CommandPalette, type ShellCommand } from '@/features/search';
import { Surprises } from '@/features/surprises';
import { SettingsModal, type SettingsPage } from '@/features/settings';
import { ShortcutsHelp, type ShortcutCommand } from '@/features/shortcuts';
import { historyTitle, SheetHistoryModal } from '@/features/history';
import { SessionSummary, Statistics } from '@/features/session';
import { CopyReminder, useLinkedFile, useSheetFile } from '@/features/file-actions';
import {
  characterFileScope, downloadSheet, saveCharacter, type CharacterCollection, type CharacterEntry,
} from '@/shared/sheet/model';
import type { NotifyStatus } from '@/shared/types/status';
import { EditingContext } from '@/shared/sheet/editing';
import type { EditTarget } from '@/shared/sheet/editing';
import type { Chapter } from '@/shared/sheet/sections';
import type { SheetData } from '@/shared/sheet/types';
import SheetProvider from '@/shared/sheet/SheetProvider';
import { addressOf } from '@chroniques/ui/controls';
import { getLanguage, t } from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';
import { openThemes } from '@/shared/theme';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { characterDetail, characterName } from '@/shared/sheet/characterLabels';
import Toolbar from './Toolbar';
import EmptyRoster from './EmptyRoster';
import FirstCharacterTourPrompt from './FirstCharacterTourPrompt';
import ImportCollectionDialog from './ImportCollectionDialog';
import PasteCharacterDialog from './PasteCharacterDialog';
import SaveRecovery from './SaveRecovery';
import SheetPage from './SheetPage';
import { RosterLauncher } from './CharacterRoster';
import type { useCharacterCollection } from './hooks/useCharacterCollection';
import { useAppKeyboardShortcuts } from './hooks/useAppKeyboardShortcuts';
import { useRosterOperations, useRosterTransition } from './hooks/useRosterOperations';
import { useEditPanel } from './hooks/useEditPanel';
import { useReveal } from './hooks/useReveal';
import { useSheetTools, type SheetTool } from './hooks/useSheetTools';
import { confirmAction } from './lib/confirmAction';
import { loadExample } from './lib/exampleCharacter';
import { rememberOpeningColors } from './lib/opening';

/** The tools that lead to the settings, and the page of each. */
const SETTINGS_PAGES: Partial<Record<SheetTool, SettingsPage>> = {
  settings: 'appearance', 'settings-display': 'display', 'settings-dice': 'dice', 'settings-throws': 'throws', layout: 'layout', 'dice-settings': 'dice',
};

export interface RosterActions {
  select: (id: string) => void;
  create: () => void;
  import: () => void;
  paste: () => void;
  duplicate: () => void;
  remove: () => void;
  openNotebook: () => void;
}

interface CharacterWorkspaceProps {
  roster: ReturnType<typeof useCharacterCollection>;
  rosterOpen: boolean;
  onOpenRoster: () => void;
  onRosterDraftChange: (draft: SheetData) => void;
  rosterActionsRef: Ref<RosterActions>;
  notify: NotifyStatus;
  activeId: string | null;
  choose: (next: CharacterCollection, replace?: boolean) => void;
  firstCharacterTourPromptOpen: boolean;
  onDismissFirstCharacterTourPrompt: () => void;
}

/** The panel that a guide has opened: only the guide closes it. */
const stayOpen = () => {};

export default function CharacterWorkspace({
  roster, rosterOpen, onOpenRoster, onRosterDraftChange, rosterActionsRef,
  notify, activeId, choose, firstCharacterTourPromptOpen,
  onDismissFirstCharacterTourPrompt,
}: CharacterWorkspaceProps) {
  const { collection, change } = roster;
  const entry = activeId ? collection.characters[activeId] ?? null : null;
  const emptyRoster = !activeId && Object.keys(collection.characters).length === 0;
  const currentCollection = useRef(collection);
  currentCollection.current = collection;
  const closeDrawer = useRef<(() => boolean) | null>(null);

  const [incoming, setIncoming] = useState<CharacterCollection | null>(null);
  const [pasteCharacterOpen, setPasteCharacterOpen] = useState(false);
  /** The guide that lights up the page, when there is one. */
  const [tour, setTour] = useState<TourId | null>(null);
  const [jsonDrawerOpen, setJsonDrawerOpen] = useState(false);
  const [searchRequest, setSearchRequest] = useState({ id: 0, query: '' });
  /** On a phone, the part of the sheet in sight. */
  const [chapter, setChapter] = useState<Chapter>('combat');
  const [bandHidden, setBandHidden] = useState(false);
  const onPhone = useMediaQuery('(max-width: 760px)');
  const tools = useSheetTools();
  const { activeTool, setActiveTool, closeTool } = tools;
  const diceSettingsOpen = activeTool === 'dice-settings';
  // However one gets there, the notice that called to the notebook has nothing left to say, and would lie over it.
  useEffect(() => { if (activeTool === 'notebook') notify('', 'info', { icon: 'notebook' }); }, [activeTool, notify]);
  const reveal = useReveal(setChapter);
  const transition = useRosterTransition();
  const { busy } = transition;

  const save = useCallback(async (base: CharacterEntry, data: SheetData, generation?: string) => {
    const next = await change((latest) => saveCharacter(latest, base, data, generation));
    return next.characters[base.id];
  }, [change]);
  const sheet = useCharacterSheet({
    entry,
    generation: collection.generation,
    save,
    notify,
    editing: transition.canEdit,
    onMissing: useCallback(() => choose(currentCollection.current, true), [choose]),
  });
  const {
    data, getDraft, update, apply, theme, replace, actionHistory, undoneActions, rollback, redo, saveState, revision, flush, discardDraft,
  } = sheet;

  useEffect(rememberOpeningColors, [theme]);

  const { found } = useCollection();
  const themes = useMemo(() => openThemes(found, theme), [found, theme]);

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

  const operations = useRosterOperations({
    roster,
    sheet,
    transition,
    activeId,
    notify,
    choose,
    closeDrafts: () => closeDrawer.current?.() !== false,
    syncLinkedFile: linkedFile.sync,
    onSaveFailed: () => { setActiveTool(null); setIncoming(null); },
  });
  const { add } = operations;
  const files = useSheetFile({
    getDraft,
    characterId: activeId,
    onImport: (imported) => { add(imported, { imported: true }); },
    onCollectionFile: (backup) => { setActiveTool(null); setIncoming(backup); },
    getCollection: operations.getSavedCollection,
    notify,
  });
  const columns = usePageColumns(data);
  const finds = useCollection();
  const isNotebookFound = useHasNotebook();
  const { plainSheet } = usePreferences();
  const magic = castsSpells(data);
  const currentChapter = chapter === 'magie' && !magic ? 'combat' : chapter;
  const {
    panel, editing, close: closePanel, goTo, goBack, addRow, cancel,
  } = useEditPanel({
    getDraft,
    apply,
    onOpen: () => setActiveTool(null),
    onItemAdded: (title) => notify(t('paletteAdded', { name: title }), 'success'),
    onOpenCompanions: () => setActiveTool('companions'),
  });
  const otherCharacters = useMemo(() => Object.values(collection.characters)
    .filter(({ id }) => id !== activeId)
    .map(({ id, data: other }) => ({ id, label: characterName(other), detail: characterDetail(other) })), [activeId, collection.characters]);
  const otherSheets = useMemo(() => Object.values(collection.characters).filter(({ id }) => id !== activeId).map(({ data: other }) => other), [activeId, collection.characters]);
  const createCharacter = () => { add({}); };
  const tryExampleCharacter = async () => {
    try {
      add(await loadExample(getLanguage()));
    } catch {
      notify(t('collectionOperationFailed'), 'error');
    }
  };
  const pasteCharacter = () => setPasteCharacterOpen(true);

  useImperativeHandle(rosterActionsRef, () => ({
    select: operations.select,
    create: createCharacter,
    import: () => { if (!transition.isRunning()) files.openPicker('character'); },
    paste: pasteCharacter,
    duplicate: () => { add(getDraft()); },
    remove: operations.remove,
    openNotebook: () => setActiveTool('notebook'),
  }));

  const openTour = (next: TourId) => {
    setActiveTool(null);
    closePanel();
    setTour(next);
  };
  const closeTour = useCallback(() => {
    setTour(null);
    closePanel();
  }, [closePanel]);
  const { edit: openPanel } = editing;
  const showPanel = useCallback((target: EditTarget | null) => (target ? openPanel(target) : closePanel()), [openPanel, closePanel]);
  const undo = () => {
    const [latest] = actionHistory;
    if (latest) rollback(latest.id);
    notify(latest ? t('paletteUndone', { label: historyTitle(latest) }) : t('paletteNothingToUndo'), 'info');
  };
  const redoLast = () => {
    const next = undoneActions.at(-1);
    if (next) redo(next.id);
    notify(next ? t('paletteRedone', { label: historyTitle(next) }) : t('paletteNothingToRedo'), 'info');
  };
  const openRoster = () => {
    setActiveTool(null);
    onOpenRoster();
  };
  const glanceAt = useCallback((selector: string | null) => reveal(selector, true), [reveal]);
  const openJson = () => {
    setActiveTool(null);
    setJsonDrawerOpen(true);
  };
  const runShellCommand = (command: ShellCommand, value = '') => {
    switch (command) {
      case 'open-tool': tools.openTool(value); break;
      case 'undo': undo(); break;
      case 'redo': redoLast(); break;
      case 'export': files.exportFile(); break;
      case 'export-all': files.exportAll(); break;
      case 'import': files.openPicker('character'); break;
      case 'import-all': files.openPicker('collection'); break;
      case 'paste': pasteCharacter(); break;
      case 'new-character': createCharacter(); break;
      case 'roster': openRoster(); break;
      case 'json': openJson(); break;
      case 'portraits': window.location.assign(addressOf('portraits', import.meta.env.BASE_URL)); break;
      case 'guide': if (value in TOURS) openTour(value as TourId); break;
      default: operations.select(value);
    }
  };
  const tryExample = (query: string) => {
    setActiveTool('search');
    setSearchRequest((current) => ({ id: current.id + 1, query }));
  };
  const runShortcut = (command: ShortcutCommand) => {
    switch (command) {
      case 'palette': tools.toggleTool('search'); break;
      case 'undo': undo(); break;
      case 'redo': redoLast(); break;
      case 'portrait': editing.edit({ kind: 'portrait' }); break;
      case 'states': editing.edit({ kind: 'states' }); break;
      case 'inspiration': {
        const gained = !hasInspiration(getDraft());
        apply((current) => withInspiration(current, gained));
        notify(t(gained ? 'paletteInspirationGained' : 'paletteInspirationSpent'), 'success');
        break;
      }
      case 'turn': {
        const ended = endingText(getDraft());
        apply(currentRound(getDraft()) === null ? startFight : nextTurn);
        if (ended) notify(ended, 'info');
        break;
      }
      case 'close':
        if (activeTool) setActiveTool(null);
        else closePanel();
        break;
      default: tools.toggleTool(command);
    }
  };

  useAppKeyboardShortcuts({
    openTool: activeTool ?? (panel && 'edit'),
    onCommand: runShortcut,
    enabled: Boolean(activeId) && !busy && !incoming && !rosterOpen && !tour && !diceSettingsOpen,
  });

  // The rows may have changed under the panel: another tab, a file, an older version of the sheet.
  useEffect(closePanel, [revision, closePanel]);

  useLayoutEffect(() => {
    if (rosterOpen) onRosterDraftChange(data);
  }, [data, onRosterDraftChange, rosterOpen]);

  const shine = useRested();
  const showRest = (kind: 'long' | 'short') => {
    shine();
    notify(t(kind === 'long' ? 'longRestTaken' : 'shortRestTaken'), 'success');
  };

  const closeSearch = useCallback(() => closeTool('search'), [closeTool]);

  return (
    <SheetProvider data={data} update={update} apply={apply} actionHistory={actionHistory} undoneActions={undoneActions} rollback={rollback} redo={redo}>
      <DiceProvider>
        <EditingContext.Provider value={editing}>
          <main aria-busy={busy || undefined} inert={busy} data-json-drawer-open={jsonDrawerOpen || undefined}>
            <Toolbar
              hasCharacter={Boolean(activeId)}
              brief={Boolean(activeId) && (bandHidden || (onPhone && currentChapter !== 'combat'))}
              search={activeId && (
                <CommandPalette
                  isOpen={activeTool === 'search'}
                  onOpen={() => setActiveTool('search')}
                  onClose={closeSearch}
                  characters={otherCharacters}
                  themes={themes}
                  notify={notify}
                  onReveal={reveal}
                  onShellCommand={runShellCommand}
                  request={searchRequest}
                />
              )}
              roster={(
                <RosterLauncher
                  activeId={entry?.id ?? null}
                  data={data}
                  isOpen={rosterOpen}
                  onOpen={openRoster}
                />
              )}
              fileActions={{
                open: activeTool === 'file',
                onToggle: () => tools.toggleTool('file'),
                onLoad: files.openPicker,
                onSave: (kind: string) => (kind === 'character' ? files.exportFile() : files.exportAll()),
                hasCharacter: Boolean(entry),
                onPasteCharacter: pasteCharacter,
                onOpenJson: openJson,
                linkedFile,
              }}
              canUndo={actionHistory.length > 0}
              onUndo={undo}
              onRedo={undoneActions.length > 0 ? redoLast : undefined}
              onOpenHistory={() => setActiveTool('history')}
              onOpenSession={() => setActiveTool('session')}
              onOpenNotebook={isNotebookFound ? () => setActiveTool('notebook') : undefined}
              hasNews={isNotebookFound && hasNews(finds)}
              onOpenSettings={() => setActiveTool('settings')}
              onOpenHelp={() => setActiveTool('shortcuts')}
            />
            {jsonDrawerOpen && <JsonDrawer data={data} onApply={replace} onLookAt={glanceAt} closeRef={closeDrawer} onClose={() => setJsonDrawerOpen(false)} />}
            {emptyRoster && (
              <EmptyRoster onCreate={createCharacter} onTryExample={tryExampleCharacter} onImport={() => files.openPicker('character')} onPaste={pasteCharacter} />
            )}
            {activeId && (
              <>
                <CopyReminder
                  characters={Object.values(collection.characters)}
                  linkedId={linkedFile.status === 'none' ? null : activeId}
                  onCopy={(isAlone) => (isAlone ? files.exportFile() : files.exportAll())}
                />
                <SheetPage key={revision} theme={theme} columns={columns} chapter={currentChapter} onBandHidden={setBandHidden} />
                <TurnTracker notify={notify} />
                <DiceDock trayOpen={activeTool === 'dice'} onToggleTray={() => tools.toggleTool('dice')} onOpenSettings={() => setActiveTool('dice-settings')}>
                  <CatVisit isQuiet={!activeTool && !panel && !rosterOpen && !jsonDrawerOpen && !tour && currentRound(data) === null} />
                </DiceDock>
                <Chapters
                  current={currentChapter}
                  magic={magic}
                  diceOpen={activeTool === 'dice'}
                  onChoose={(next) => {
                    setChapter(next);
                    closeTool('dice');
                    window.scrollTo({ top: 0, behavior: 'instant' });
                  }}
                  onToggleDice={() => tools.toggleTool('dice')}
                />
                {panel && <EditDrawer {...panel} onGoTo={goTo} onGoBack={goBack} onAddRow={addRow} onCancel={cancel} onClose={tour ? stayOpen : closePanel} onRested={showRest} />}
                <SettingsModal
                  openAt={(activeTool && SETTINGS_PAGES[activeTool]) ?? null}
                  onClose={() => setActiveTool(diceSettingsOpen ? 'dice' : null)}
                  theme={theme}
                  onThemeChange={(value) => update('theme', value)}
                  columns={columns}
                />
                <SessionSummary characterId={activeId} revision={revision} isOpen={activeTool === 'session'} onClose={() => setActiveTool(null)} notify={notify} onOpenStatistics={() => setActiveTool('statistics')} />
                <Statistics isOpen={activeTool === 'statistics'} onClose={() => setActiveTool(null)} onOpenSession={() => setActiveTool('session')} />
                <Companions isOpen={activeTool === 'companions' || activeTool === 'party-photo'} isPhoto={activeTool === 'party-photo'} onClose={() => setActiveTool(null)} others={otherSheets} notify={notify} />
                <Notebook isOpen={activeTool === 'notebook'} onClose={() => setActiveTool(null)} />
                <SheetHistoryModal isOpen={activeTool === 'history'} onClose={() => setActiveTool(null)} />
                <ShortcutsHelp isOpen={activeTool === 'shortcuts'} onClose={() => setActiveTool(null)} onStartTour={openTour} onTryExample={tryExample}>
                  {!plainSheet && <LastLine />}
                </ShortcutsHelp>
                <DiceFlash />
                <DiceGift characterId={activeId} notify={notify} />
                {!plainSheet && <Surprises notify={notify} />}
                <SaveRecovery
                  state={saveState}
                  onRetrySave={flush}
                  onDownload={() => downloadSheet(getDraft())}
                  onDiscard={() => { if (confirmAction(t('discardDraftPrompt'))) discardDraft(); }}
                />
              </>
            )}
            <ImportCollectionDialog
              isOpen={Boolean(incoming)}
              busy={busy}
              onImport={async (replaceAll) => {
                if (incoming && await operations.importCollection(incoming, replaceAll)) setIncoming(null);
              }}
              onClose={() => setIncoming(null)}
            />
            <PasteCharacterDialog
              isOpen={pasteCharacterOpen}
              busy={busy}
              onAdd={(pasted) => add(pasted, { imported: true })}
              onClose={() => setPasteCharacterOpen(false)}
            />
            <input ref={files.inputRef} type="file" accept=".json" hidden onChange={files.importFile} />
            <FirstCharacterTourPrompt
              isOpen={firstCharacterTourPromptOpen}
              onDismiss={onDismissFirstCharacterTourPrompt}
              onStartTour={() => openTour('quick')}
            />
            <QuickTour tour={tour} onClose={closeTour} onShowChapter={setChapter} onShowPanel={showPanel} />
          </main>
        </EditingContext.Provider>
      </DiceProvider>
    </SheetProvider>
  );
}
