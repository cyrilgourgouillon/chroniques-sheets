import { useEffect } from 'react';
import { KEYBOARD_SHORTCUTS } from '@/features/shortcuts';

const TOOL_BY_KEY = Object.fromEntries(KEYBOARD_SHORTCUTS
  .filter(({ command }) => ['quick-reference', 'appearance', 'dice'].includes(command))
  .map(({ key, command }) => [key.toLowerCase(), command]));

interface AppKeyboardShortcutsOptions {
  activeTool: string | null;
  enabled?: boolean;
  setActiveTool: (tool: string | null) => void;
  showCombatSummary: boolean;
  showShortcuts: boolean;
  setShowShortcuts: (visible: boolean) => void;
  toggleTool: (tool: string) => void;
  requestSearchQuery: (query: string) => void;
  focusSectionNavigation: () => void;
}

export function useAppKeyboardShortcuts({
  activeTool,
  enabled = true,
  setActiveTool,
  showCombatSummary,
  showShortcuts,
  setShowShortcuts,
  toggleTool,
  requestSearchQuery,
  focusSectionNavigation,
}: AppKeyboardShortcutsOptions) {
  useEffect(() => {
    if (!enabled) return undefined;
    const isTyping = (target: EventTarget | null) => target instanceof HTMLElement && (
      target.isContentEditable || target.closest('input, textarea, select, [contenteditable="true"]')
    );
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === 'escape' && (showShortcuts || activeTool)) {
        event.preventDefault();
        if (showShortcuts) setShowShortcuts(false);
        else setActiveTool(null);
        return;
      }
      if (showShortcuts) {
        if (key === '?') setShowShortcuts(false);
        return;
      }
      if ((event.ctrlKey || event.metaKey) && key === 'k') {
        if (!showCombatSummary) {
          event.preventDefault();
          setActiveTool('search');
        }
        return;
      }
      if ((event.ctrlKey || event.metaKey) && (event.key === '>' || (event.code === 'Period' && event.shiftKey))) {
        if (!showCombatSummary) {
          event.preventDefault();
          setActiveTool('search');
          requestSearchQuery('>');
        }
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
      if (key === '/' && !showCombatSummary) {
        event.preventDefault();
        setActiveTool('search');
      } else if (key === 'n' && !showCombatSummary) {
        event.preventDefault();
        focusSectionNavigation();
      } else if (key === '?') {
        event.preventDefault();
        setShowShortcuts(true);
      } else if (key === 'd') {
        toggleTool('dice');
      } else if (!showCombatSummary && TOOL_BY_KEY[key]) {
        toggleTool(TOOL_BY_KEY[key]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeTool,
    enabled,
    focusSectionNavigation,
    requestSearchQuery,
    setActiveTool,
    setShowShortcuts,
    showCombatSummary,
    showShortcuts,
    toggleTool,
  ]);
}
