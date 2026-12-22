import { useEffect, useEffectEvent } from 'react';
import { commandOfKey, type ShortcutCommand } from '@/features/shortcuts';
import { isTyping } from '@/shared/hooks/usePageKeys';

interface AppKeyboardShortcutsOptions {
  enabled: boolean;
  combatView: boolean;
  /** A panel or the help is open: Escape closes it, and only its own key answers. */
  openTool: string | null;
  onCommand: (command: ShortcutCommand) => void;
}

/** Ctrl or ⌘ with K and Z, then the single keys listed in `features/shortcuts`. */
export function useAppKeyboardShortcuts({
  enabled, combatView, openTool, onCommand,
}: AppKeyboardShortcutsOptions) {
  const readCommand = (event: KeyboardEvent): ShortcutCommand | undefined => {
    const key = event.key.toLowerCase();
    if (key === 'escape') return openTool ? 'close' : undefined;
    if (event.altKey) return undefined;
    if (event.ctrlKey || event.metaKey) {
      if (key === 'k') return 'palette';
      // A field undoes its own typing.
      return key === 'z' && !event.shiftKey && !isTyping(event.target) && !openTool ? 'undo' : undefined;
    }
    if (isTyping(event.target)) return undefined;
    const command = commandOfKey(event.key, combatView);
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
