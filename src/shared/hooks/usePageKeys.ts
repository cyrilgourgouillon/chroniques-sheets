import { useEffect, useEffectEvent } from 'react';
import { getPreferences } from '../preferences';

export const isTyping = (target: EventTarget | null) => target instanceof HTMLElement && (
  target.isContentEditable || target.closest('input:not([type="radio"], [type="checkbox"]), textarea, select, [contenteditable="true"]') !== null
);

/** Listens to plain keys pressed on the page: never while typing, in a dialog, with Ctrl, ⌘ or Alt, or once a setting turned them off. */
export function usePageKeys(onKey: (event: KeyboardEvent) => void) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || !getPreferences().keyShortcuts) return;
    if (isTyping(event.target) || document.querySelector('dialog[open], [role="dialog"], [role="menu"]')) return;
    onKey(event);
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => handle(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Effect Events are not dependencies
  }, []);
}
