import { useCallback, useEffect, useRef } from 'react';
import '../blocks/Rested.css';

const SHINES_MS = 2400;

/** Lights up the sheet for a moment, once a rest is over. Called with the change itself: the gauges take their time from there. */
export function useRested() {
  const timer = useRef(0);
  const settle = useCallback(() => {
    window.clearTimeout(timer.current);
    delete document.documentElement.dataset.rested;
  }, []);
  useEffect(() => settle, [settle]);
  return useCallback(() => {
    settle();
    document.documentElement.dataset.rested = 'true';
    timer.current = window.setTimeout(settle, SHINES_MS);
  }, [settle]);
}
