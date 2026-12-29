import { useEffect, useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
let isShown = false;

function show(next: boolean) {
  isShown = next;
  listeners.forEach((listener) => listener());
}

/** Tells the rest of the page that dice are on the table, without redrawing everything that can roll. */
export function useShowThrow(isOnTable: boolean) {
  useEffect(() => {
    if (!isOnTable) return undefined;
    show(true);
    return () => show(false);
  }, [isOnTable]);
}

/** Whether a throw, or its result, is over the page. */
export const useThrowShown = () => useSyncExternalStore((listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
}, () => isShown);
