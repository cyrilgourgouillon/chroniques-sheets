const LONGEST_WAIT_MS = 3000;
const SHORT_PAUSE_MS = 120;

export const pause = (delay: number) => new Promise<void>((resolve) => { window.setTimeout(resolve, delay); });

/** Once the page has nothing better to do. Some browsers cannot tell: a short pause then lets it breathe. */
export const whenIdle = () => (typeof window.requestIdleCallback === 'function'
  ? new Promise<void>((resolve) => { window.requestIdleCallback(() => resolve(), { timeout: LONGEST_WAIT_MS }); })
  : pause(SHORT_PAUSE_MS));
