import { useEffect, useRef, useState } from 'react';
import { useCharacterSheet } from '@/features/character';
import { CombatSummary } from '@/features/combat';
import { DiceFlash, DiceProvider, DiceTray } from '@/features/dice';
import { SheetNav } from '@/features/navigation';
import { AppearancePanel } from '@/features/appearance';
import { QuickReferencePanel } from '@/features/quick-reference';
import { SheetSearch } from '@/features/search';
import { ShortcutsHelp } from '@/features/shortcuts';
import { SettingsModal } from '@/features/settings';
import { SheetHistoryModal } from '@/features/history';
import { useLinkedFile, useSheetFile } from '@/features/file-actions';
import { downloadRawFile } from '@/shared/sheet/model';
import SheetProvider from '@/shared/sheet/SheetProvider';
import { translate as t, useLanguage } from '@/shared/i18n';
import Toolbar from './Toolbar';
import JsonDrawer from './JsonDrawer';
import CharacterSheet from './CharacterSheet';
import SaveRecovery from './SaveRecovery';
import { useStatusMessage } from './hooks/useStatusMessage';
import { useAppKeyboardShortcuts } from './hooks/useAppKeyboardShortcuts';

export default function App() {
  const language = useLanguage();
  const [showCombatSummary, setShowCombatSummary] = useState(false);
  const [toolbarHidden, setToolbarHidden] = useState(false);
  const [activeTool, setActiveTool] = useState(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [jsonDrawerOpen, setJsonDrawerOpen] = useState(false);
  const [searchRequest, setSearchRequest] = useState({ id: 0, query: '' });
  const [restRequest, setRestRequest] = useState({ id: 0, rest: null });
  const [sectionRevealRequest, setSectionRevealRequest] = useState({ id: 0, section: null });
  const toggleTool = (tool) => setActiveTool((current) => (current === tool ? null : tool));
  const requestSearchQuery = (query) => setSearchRequest((current) => ({ id: current.id + 1, query }));
  const requestRest = (rest) => setRestRequest((current) => ({ id: current.id + 1, rest }));
  const requestSectionReveal = (section) => setSectionRevealRequest((current) => ({ id: current.id + 1, section }));
  const openTool = (tool) => {
    if (tool === 'shortcuts') {
      setActiveTool(null);
      setShowShortcuts(true);
    } else if (['sections', 'file', 'dice', 'quick-reference', 'appearance', 'settings', 'history'].includes(tool)) {
      setShowShortcuts(false);
      setActiveTool(tool);
    }
  };
  useAppKeyboardShortcuts({
    activeTool, setActiveTool, showCombatSummary, showShortcuts, setShowShortcuts, toggleTool, requestSearchQuery,
  });
  const [status, notify] = useStatusMessage();
  const statusRef = useRef<HTMLSpanElement>(null);
  const {
    data,
    update,
    apply,
    theme,
    replace,
    actionHistory,
    rollback,
    saveFailed,
    retrySave,
    corruptRecovery,
    discardCorruptRecovery,
  } = useCharacterSheet({ notify });
  const {
    inputRef, openPicker, importFile, exportFile,
  } = useSheetFile({
    data,
    onImport: replace,
    notify,
  });
  const linkedFile = useLinkedFile({ data, onLoad: replace, notify });

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t('Chroniques — Fiche de personnage');
  }, [language]);

  useEffect(() => {
    const statusElement = statusRef.current;
    if (!statusElement) return;

    if (!status.message) {
      if (statusElement.matches(':popover-open')) statusElement.hidePopover();
      return;
    }

    if (statusElement.matches(':popover-open')) statusElement.hidePopover();
    statusElement.showPopover();
  }, [status.message]);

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
          data-view={showCombatSummary ? 'combat-summary' : 'sheet'}
          data-toolbar-hidden={toolbarHidden ? 'true' : undefined}
          data-json-drawer-open={jsonDrawerOpen ? 'true' : undefined}
        >
          <Toolbar
            onOpenSettings={() => setActiveTool('settings')}
            onOpenHistory={() => setActiveTool('history')}
            onToggleCombatSummary={() => { setJsonDrawerOpen(false); setShowCombatSummary((current) => !current); }}
            combatSummaryOpen={showCombatSummary}
            fileActions={!showCombatSummary ? {
              open: activeTool === 'file',
              onToggle: () => toggleTool('file'),
              onLoad: openPicker,
              onSave: exportFile,
              onOpenJson: () => { setActiveTool(null); setJsonDrawerOpen(true); },
              linkedFile,
            } : null}
          />
          {jsonDrawerOpen && <JsonDrawer data={data} onApply={replace} onClose={() => setJsonDrawerOpen(false)} />}
          <span
            ref={statusRef}
            id="save-status"
            popover="manual"
            data-tone={status.tone}
            className={status.message ? 'show' : undefined}
            role="status"
          >
            {status.message}
          </span>
          {showCombatSummary ? <CombatSummary onBack={() => setShowCombatSummary(false)} /> : <CharacterSheet onOpenAppearance={() => setActiveTool('appearance')} restRequest={restRequest} sectionRevealRequest={sectionRevealRequest} />}
          <div className="sheet-tools" role="group" aria-label={t('Outils de la fiche')}>
            {!showCombatSummary && (
            <SheetSearch
              open={activeTool === 'search'}
              onToggle={() => toggleTool('search')}
              notify={notify}
              onOpenTool={openTool}
              onOpenRest={requestRest}
              onRevealSection={requestSectionReveal}
              searchRequest={searchRequest}
            />
            )}
            {!showCombatSummary && (
            <QuickReferencePanel open={activeTool === 'quick-reference'} onToggle={() => toggleTool('quick-reference')} />
            )}
            {!showCombatSummary && (
            <SheetNav
              open={activeTool === 'sections'}
              onToggle={() => toggleTool('sections')}
              onOpenSettings={() => setActiveTool('settings')}
            />
            )}
            <DiceTray open={activeTool === 'dice'} onToggle={() => toggleTool('dice')} />
            {!showCombatSummary && (
            <AppearancePanel open={activeTool === 'appearance'} onToggle={() => toggleTool('appearance')} />
            )}
            {!showCombatSummary && (
            <ShortcutsHelp
              open={showShortcuts}
              onToggle={() => setShowShortcuts((current) => !current)}
              onClose={() => setShowShortcuts(false)}
            />
            )}
          </div>
          <SettingsModal
            isOpen={activeTool === 'settings'}
            onClose={() => setActiveTool(null)}
            theme={theme}
            onThemeChange={(value) => update('theme', value)}
          />
          <SheetHistoryModal
            isOpen={activeTool === 'history'}
            onClose={() => setActiveTool(null)}
          />
          <DiceFlash reduceMotion={data.reduce_motion === 'true'} />
          <SaveRecovery
            saveFailed={saveFailed}
            onRetrySave={retrySave}
            corruptRecovery={corruptRecovery}
            onDownloadCorrupt={() => corruptRecovery && downloadRawFile(corruptRecovery.raw, 'fiche-secours.json')}
            onDiscardCorrupt={discardCorruptRecovery}
          />
          <input ref={inputRef} type="file" accept=".json" hidden onChange={importFile} />
        </main>
      </DiceProvider>
    </SheetProvider>
  );
}
