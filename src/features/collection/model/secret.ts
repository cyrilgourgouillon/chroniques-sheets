import { normalized } from '@/shared/utils/normalized';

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

/** Each step of it in words, in either language, as an arrow, or as an emoji. */
const STEPS = {
  up: '(?:haut|up|[\\^↑⇧⇑▲⬆🔼👆☝])',
  down: '(?:bas|down|[v↓⇩⇓▼⬇🔽👇])',
  left: '(?:gauche|left|[<←⇦⇐◀⬅👈])',
  right: '(?:droite?|right|[>→⇨⇒▶➡👉])',
  b: '[bⓑ🅱]',
  a: '[aⓐ🅰]',
} as const;
/** What may stand between two steps, with the marks that some keyboards add to an emoji: its style and its skin. */
const GAP = '[\\s,;.+/|–—\\-\\u{FE0F}\\u{1F3FB}-\\u{1F3FF}]*';
const WRITTEN = new RegExp(`^${(['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'b', 'a'] as const).map((step) => STEPS[step]).join(GAP)}${GAP}(?:start)?$`, 'u');

/** Whether the old code is written there, from the first step to the last: a phone has no arrows to press. */
export const isWrittenCode = (text: string) => WRITTEN.test(normalized(text).trim());

/** As many as its faces, one after the other. */
const TAPS = 20;
const TAPS_WITHIN_MS = 9000;

/** Follows the taps on the d20, given by their time. */
export function readTaps(before: readonly number[], now: number) {
  const taps = [...before, now].slice(-TAPS);
  const isComplete = taps.length === TAPS && now - taps[0] <= TAPS_WITHIN_MS;
  return { taps: isComplete ? [] : taps, isComplete };
}
