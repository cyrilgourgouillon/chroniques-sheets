/** Long enough for a few drawings, short enough for the next touch. */
const SLICE_MS = 9;

const waiting = new Set<() => void>();
let isWorking = false;

function work() {
  const end = performance.now() + SLICE_MS;
  for (const task of waiting) {
    waiting.delete(task);
    task();
    if (performance.now() > end) break;
  }
  isWorking = waiting.size > 0;
  if (isWorking) setTimeout(work);
}

/** Does it soon, a few at a time, in the order in which they were asked for. Returns what forgets about it. */
export function whenIdle(task: () => void) {
  waiting.add(task);
  if (!isWorking) {
    isWorking = true;
    setTimeout(work);
  }
  return () => { waiting.delete(task); };
}
