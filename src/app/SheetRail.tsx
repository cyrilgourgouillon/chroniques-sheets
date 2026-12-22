import { AppearancePanel } from '@/features/appearance';
import { DiceTray } from '@/features/dice';
import { SheetNav } from '@/features/navigation';
import { QuickReferencePanel } from '@/features/quick-reference';
import { CommandPalette, type ShellCommand } from '@/features/search';
import { ShortcutsHelp } from '@/features/shortcuts';
import { THEMES } from '@/features/settings';
import type { NotifyStatus } from '@/shared/types/status';
import { t } from '@/shared/i18n';
import type { SheetTools } from './hooks/useSheetTools';

interface SheetRailProps {
  tools: SheetTools;
  /** The combat summary only keeps the dice, the palette and the shortcuts. */
  combatSummary: boolean;
  revision: number;
  notify: NotifyStatus;
  searchRequest: { id: number; query: string };
  characters: { id: string; label: string; detail: string }[];
  onShellCommand: (command: ShellCommand, value?: string) => void;
  onTryExample: (query: string) => void;
  onRevealSection: (section: string) => void;
  onJumpToSection: (section: string) => void;
  onStartTour: () => void;
}

/** The section navigation, followed by the tools of the sheet. */
export default function SheetRail({
  tools, combatSummary, revision, notify, searchRequest, characters, onShellCommand, onTryExample, onRevealSection, onJumpToSection, onStartTour,
}: SheetRailProps) {
  const {
    activeTool, setActiveTool, toggleTool, showShortcuts, setShowShortcuts, mobileToolsOpen, closeMobileTools, toggleMobileTools,
  } = tools;

  return (
    <div className="sheet-rail">
      {!combatSummary && (
        <SheetNav
          key={revision}
          onJump={onJumpToSection}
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
            open={activeTool === 'dice' || activeTool === 'dice-settings'}
            onToggle={() => toggleTool('dice')}
            onOpenSettings={() => setActiveTool('dice-settings')}
          />
          {!combatSummary && (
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
                  <path d="M4 12h.01M12 12h.01M20 12h.01" strokeWidth="3" />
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
        <div className="sheet-tool-search">
          <CommandPalette
            open={activeTool === 'search'}
            onToggle={() => toggleTool('search')}
            combatView={combatSummary}
            characters={characters}
            themes={THEMES}
            notify={notify}
            onRevealSection={onRevealSection}
            onShellCommand={onShellCommand}
            request={searchRequest}
          />
        </div>
        <div className="sheet-tool-shortcuts">
          <ShortcutsHelp
            isOpen={showShortcuts}
            onToggle={() => {
              closeMobileTools();
              setShowShortcuts((current) => !current);
            }}
            onClose={() => setShowShortcuts(false)}
            onStartTour={onStartTour}
            onTryExample={onTryExample}
          />
        </div>
      </div>
    </div>
  );
}
