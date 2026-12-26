import { useEffect, useEffectEvent } from 'react';
import { commandOfKey, type ShortcutCommand } from '@/features/shortcuts';
import { isTyping } from '@/shared/hooks/usePageKeys';
import { getPreferences } from '@/shared/preferences';

interface AppKeyboardShortcutsOptions {
  enabled: boolean;
  /** A panel or a tool is open: Escape closes it, and only its own key answers. */
  openTool: string | null;
  onCommand: (command: ShortcutCommand) => void;
}

/** Ctrl or ⌘ with K, Z and Y, then the single keys listed in `features/shortcuts`, which a setting turns off. */
export function useAppKeyboardShortcuts({ enabled, openTool, onCommand }: AppKeyboardShortcutsOptions) {
  const readCommand = (event: KeyboardEvent): ShortcutCommand | undefined => {
    const key = event.key.toLowerCase();
    if (key === 'escape') return openTool ? 'close' : undefined;
    if (event.altKey) return undefined;
    if (event.ctrlKey || event.metaKey) {
      if (key === 'k') return 'palette';
      // A field undoes its own typing. The history shows what both of them do.
      if (isTyping(event.target) || (openTool && openTool !== 'history')) return undefined;
      if (key === 'y' || (key === 'z' && event.shiftKey)) return 'redo';
      return key === 'z' ? 'undo' : undefined;
    }
    if (isTyping(event.target) || !getPreferences().keyShortcuts) return undefined;
    const command = commandOfKey(event.key);
    return openTool && openTool !== command ? undefined : command;
  };
  const handle = useEffectEvent((event: KeyboardEvent) => {
    const command = readCommand(event);
    if (!command) return;
    event.preventDefault();
    onCommand(command);
  });

  useEffect(() => {
    if (!enabled) return undefined;
    const listener = (event: KeyboardEvent) => handle(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Effect Events are not dependencies
  }, [enabled]);
}
