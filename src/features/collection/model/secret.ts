/** An old one. Everybody who knows it learnt it from somebody else. */
const CODE = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
/** From here on, the keys belong to the code, not to the shortcuts of the page. */
const COMMITTED = 9;

/** How much of the code the last keys pressed have already typed. */
function typedSoFar(keys: readonly string[]) {
  for (let length = Math.min(keys.length, CODE.length); length > 0; length -= 1) {
    if (CODE.slice(0, length).every((key, index) => key === keys[keys.length - length + index])) return length;
  }
  return 0;
}

/** Follows the keys one by one. */
export function readCode(before: readonly string[], key: string) {
  const keys = [...before, key.toLowerCase()].slice(-CODE.length);
  const length = typedSoFar(keys);
  return { keys, isCommitted: length >= COMMITTED, isComplete: length === CODE.length };
}

/** Shorter than this, the finger only touched the screen. Longer than that, it drew something. */
const TAP_WITHIN_PX = 12;
const SWIPE_FROM_PX = 36;

/** Without a keyboard, a finger draws the arrows, and two taps stand for the letters. Null when it did neither. */
export function keyOfTouch(across: number, down: number, before: string | undefined) {
  const [width, height] = [Math.abs(across), Math.abs(down)];
  if (Math.max(width, height) < TAP_WITHIN_PX) return before === 'b' ? 'a' : 'b';
  if (Math.max(width, height) < SWIPE_FROM_PX) return null;
  if (width > height) return across > 0 ? 'arrowright' : 'arrowleft';
  return down > 0 ? 'arrowdown' : 'arrowup';
}

/** As many as its faces, one after the other. */
const TAPS = 20;
const TAPS_WITHIN_MS = 9000;

/** Follows the taps on the d20, given by their time. */
export function readTaps(before: readonly number[], now: number) {
  const taps = [...before, now].slice(-TAPS);
  const isComplete = taps.length === TAPS && now - taps[0] <= TAPS_WITHIN_MS;
  return { taps: isComplete ? [] : taps, isComplete };
}
