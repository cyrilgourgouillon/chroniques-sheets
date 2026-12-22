import {
  useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref,
} from 'react';
import { useNavigate } from 'react-router';
import { useCharacterSheet } from '@/features/character';
import { CombatSummary } from '@/features/combat';
import { DiceFlash, DiceProvider } from '@/features/dice';
import { QuickTour } from '@/features/navigation';
import { LayoutModal, SettingsModal } from '@/features/settings';
import { SheetHistoryModal } from '@/features/history';
import { useLinkedFile, useSheetFile } from '@/features/file-actions';
import {
  characterFileScope, downloadSheet, saveCharacter, type CharacterCollection, type CharacterEntry,
} from '@/shared/sheet/model';
import type { NotifyStatus } from '@/shared/types/status';
import {
  foldField, SECTIONS, sectionAnchor, withSectionsFolded,
} from '@/shared/sheet/sections';
import type { SheetData } from '@/shared/sheet/types';
import SheetProvider from '@/shared/sheet/SheetProvider';
import { t } from '@/shared/i18n';
import type { ShellCommand } from '@/features/search';
import type { ShortcutCommand } from '@/features/shortcuts';
import { useTileLayoutOf } from '@/shared/hooks/useTileLayout';
import { orderedTiles } from '@/shared/sheet/tileLayout';
import Toolbar from './Toolbar';
import JsonDrawer from './JsonDrawer';
import CharacterSheet from './CharacterSheet';
import EmptyRoster from './EmptyRoster';
import FirstCharacterTourPrompt from './FirstCharacterTourPrompt';
import ImportCollectionDialog from './ImportCollectionDialog';
import PasteCharacterDialog from './PasteCharacterDialog';
import SaveRecovery from './SaveRecovery';
import SheetRail from './SheetRail';
import { characterDetail, characterName } from './characterLabels';
import { RosterLauncher } from './CharacterRoster';
import { characterPath } from './characterRoutes';
import type { useCharacterCollection } from './hooks/useCharacterCollection';
import { useAppKeyboardShortcuts } from './hooks/useAppKeyboardShortcuts';
import { useRosterOperations, useRosterTransition } from './hooks/useRosterOperations';
import { useSectionNavigation } from './hooks/useSectionNavigation';
import { useSheetTools } from './hooks/useSheetTools';
import { useToolbarAutoHide } from './hooks/useToolbarAutoHide';
import { confirmAction } from './lib/confirmAction';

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
  const currentCollection = useRef(collection);
  currentCollection.current = collection;
  const closeDrawer = useRef<(() => boolean) | null>(null);

  const [incoming, setIncoming] = useState<CharacterCollection | null>(null);
  const [pasteCharacterOpen, setPasteCharacterOpen] = useState(false);
  const [quickTourOpen, setQuickTourOpen] = useState(false);
  const [jsonDrawerOpen, setJsonDrawerOpen] = useState(false);
  const [searchRequest, setSearchRequest] = useState({ id: 0, query: '' });
  const [restRequest, setRestRequest] = useState<{ id: number; rest: string | null }>({ id: 0, rest: null });
  const [sectionRevealRequest, setSectionRevealRequest] = useState<{ id: number; section: string | null }>({ id: 0, section: null });
  const tools = useSheetTools();
  const { activeTool, setActiveTool, closeAll } = tools;
  const diceSettingsOpen = activeTool === 'dice-settings';
  const { goToSection, goToNavigation } = useSectionNavigation();
  const toolbarHidden = useToolbarAutoHide();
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
    data, getDraft, update, apply, theme, replace, actionHistory, rollback, saveState, revision, flush, discardDraft,
  } = sheet;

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
    onImport: (imported) => { add(imported, { imported: true }); },
    onCollectionFile: (backup) => { setActiveTool(null); setIncoming(backup); },
    getCollection: operations.getSavedCollection,
    notify,
  });
  const tileLayout = useTileLayoutOf(data);
  const otherCharacters = useMemo(() => Object.values(collection.characters)
    .filter(({ id }) => id !== activeId)
    .map(({ id, data: other }) => ({ id, label: characterName(other), detail: characterDetail(other) })), [activeId, collection.characters]);
  const createCharacter = () => { add({}); };
  const pasteCharacter = () => setPasteCharacterOpen(true);

  useImperativeHandle(rosterActionsRef, () => ({
    select: operations.select,
    create: createCharacter,
    import: () => { if (!transition.isRunning()) files.openPicker('character'); },
    paste: pasteCharacter,
    duplicate: () => { add(getDraft()); },
    remove: operations.remove,
  }));

  const focusSectionNavigation = () => {
    closeAll();
    goToNavigation();
  };
  const jumpToSection = (id: string) => {
    const section = SECTIONS.find((item) => item.id === id);
    if (!section || !document.getElementById(sectionAnchor(id))) return;
    const field = foldField(id);
    if (section.foldable !== false && data[field] === 'true') update(field, 'false');
    closeAll();
    goToSection(section.id);
  };
  const openQuickTour = () => {
    closeAll();
    setQuickTourOpen(true);
  };

  const toggleCombatSummary = () => {
    if (activeId && closeDrawer.current?.() !== false) navigate(characterPath(activeId, collection.routeAliases, !showCombatSummary));
  };
  const undo = () => {
    const [latest] = actionHistory;
    if (latest) rollback(latest.id);
    notify(latest ? t('paletteUndone', { label: latest.label }) : t('paletteNothingToUndo'), 'info');
  };
  const openTool = (tool: string) => {
    if (tool === 'sections') {
      focusSectionNavigation();
      return;
    }
    // These two describe the sheet next to them.
    if (showCombatSummary && (tool === 'quick-reference' || tool === 'appearance')) toggleCombatSummary();
    tools.openTool(tool);
  };
  const runShellCommand = (command: ShellCommand, value = '') => {
    switch (command) {
      case 'toggle-combat': toggleCombatSummary(); break;
      case 'open-tool': openTool(value); break;
      case 'rest': setRestRequest((current) => ({ id: current.id + 1, rest: value })); break;
      case 'undo': undo(); break;
      case 'export': files.exportFile(); break;
      case 'fold-all': apply((current) => withSectionsFolded(current, orderedTiles(tileLayout), true)); break;
      case 'unfold-all': apply((current) => withSectionsFolded(current, orderedTiles(tileLayout), false)); break;
      default: operations.select(value);
    }
  };
  const tryExample = (query: string) => {
    tools.openTool('search');
    setSearchRequest((current) => ({ id: current.id + 1, query }));
  };
  const runShortcut = (command: ShortcutCommand) => {
    switch (command) {
      case 'palette': tools.toggleTool('search'); break;
      case 'toggle-combat': toggleCombatSummary(); break;
      case 'undo': undo(); break;
      case 'sections': focusSectionNavigation(); break;
      case 'shortcuts': tools.setShowShortcuts((current) => !current); break;
      case 'close':
        if (tools.showShortcuts) tools.setShowShortcuts(false);
        else setActiveTool(null);
        break;
      default: tools.toggleTool(command);
    }
  };

  useAppKeyboardShortcuts({
    combatView: showCombatSummary,
    openTool: tools.showShortcuts ? 'shortcuts' : activeTool,
    onCommand: runShortcut,
    enabled: Boolean(activeId) && !busy && !incoming && !rosterOpen && !quickTourOpen && !diceSettingsOpen,
  });

  useLayoutEffect(() => {
    if (rosterOpen) onRosterDraftChange(data);
  }, [data, onRosterDraftChange, rosterOpen]);

  useEffect(() => {
    if (showCombatSummary) window.scrollTo(0, 0);
  }, [showCombatSummary]);

  return (
    <SheetProvider data={data} update={update} apply={apply} actionHistory={actionHistory} rollback={rollback}>
      <DiceProvider>
        <main
          data-theme={theme}
          aria-busy={busy || undefined}
          inert={busy}
          data-view={showCombatSummary ? 'combat-summary' : 'sheet'}
          data-mobile-tools={tools.mobileToolsOpen || undefined}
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
              onToggle: () => tools.toggleTool('file'),
              onLoad: files.openPicker,
              onSave: (kind: string) => (kind === 'character' ? files.exportFile() : files.exportAll()),
              hasCharacter: Boolean(entry),
              onPasteCharacter: pasteCharacter,
              onOpenJson: () => { setActiveTool(null); setJsonDrawerOpen(true); },
              linkedFile,
            } : null}
          />
          {jsonDrawerOpen && <JsonDrawer data={data} onApply={replace} closeRef={closeDrawer} onClose={() => setJsonDrawerOpen(false)} />}
          {emptyRoster && (
            <EmptyRoster onCreate={createCharacter} onImport={() => files.openPicker('character')} onPaste={pasteCharacter} />
          )}
          {activeId && (
            <>
              <div className={showCombatSummary ? undefined : 'sheet-workspace'}>
                <SheetRail
                  tools={tools}
                  combatSummary={showCombatSummary}
                  revision={revision}
                  notify={notify}
                  searchRequest={searchRequest}
                  characters={otherCharacters}
                  onShellCommand={runShellCommand}
                  onTryExample={tryExample}
                  onRevealSection={(section) => setSectionRevealRequest((current) => ({ id: current.id + 1, section }))}
                  onJumpToSection={jumpToSection}
                  onStartTour={openQuickTour}
                />
                {showCombatSummary ? <CombatSummary key={revision} restRequest={restRequest} /> : (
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
                onOpenLayout={() => setActiveTool('settings-layout')}
              />
              <LayoutModal
                isOpen={activeTool === 'layout' || activeTool === 'settings-layout'}
                onClose={() => setActiveTool(activeTool === 'settings-layout' ? 'settings' : null)}
              />
              <SheetHistoryModal isOpen={activeTool === 'history'} onClose={() => setActiveTool(null)} />
              <DiceFlash />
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
            onStartTour={openQuickTour}
          />
          <QuickTour isOpen={quickTourOpen} onClose={() => setQuickTourOpen(false)} showCombatSummary={showCombatSummary} />
        </main>
      </DiceProvider>
    </SheetProvider>
  );
}
