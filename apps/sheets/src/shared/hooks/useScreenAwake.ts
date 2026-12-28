import { useEffect } from 'react';

export const canKeepAwake = () => 'wakeLock' in navigator;

/** Keeps the screen on while the page shows. */
export function useScreenAwake(isWanted: boolean) {
  useEffect(() => {
    if (!isWanted || !canKeepAwake()) return undefined;
    let lock: WakeLockSentinel | undefined;
    let isAsking = false;
    let isOver = false;
    const ask = async () => {
      if (isAsking || (lock && !lock.released) || document.visibilityState !== 'visible') return;
      isAsking = true;
      try {
        const granted = await navigator.wakeLock.request('screen');
        if (isOver) await granted.release();
        else lock = granted;
      } catch {
        // Safari grants nothing to a page that was not touched yet, and a low battery refuses: the next gesture asks again.
      } finally {
        isAsking = false;
      }
    };
    ask();
    // A hidden page loses it.
    document.addEventListener('visibilitychange', ask);
    window.addEventListener('click', ask, true);
    window.addEventListener('keydown', ask, true);
    return () => {
      isOver = true;
      document.removeEventListener('visibilitychange', ask);
      window.removeEventListener('click', ask, true);
      window.removeEventListener('keydown', ask, true);
      lock?.release().catch(() => {});
    };
  }, [isWanted]);
}
