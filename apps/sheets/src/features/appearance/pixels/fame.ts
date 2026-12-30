import { drawRows, INK } from '@chroniques/common/pixels';
import type { Layer, Look } from '@chroniques/portrait';

/** Miniature, giant, and from space. */
const HAMSTER = drawRows([
  '.oo....oo.',
  'opao..oapo',
  '.oaaooaao.',
  'oaahaahaao',
  'oaakaakaao',
  'oawwppwwao',
  'oawwwwwwao',
  '.oapwwpao.',
  '..oooooo..',
], {
  o: INK, k: INK, a: '#e79a4a', h: '#f7c98c', w: '#fff3e0', p: '#ee8f9c',
});

/** Taken with a dagger, a long time ago. Something still shines in there. */
const LOST_EYE: readonly Layer[] = [
  [INK, 'M26 15h5v5h-5ZM25 13h1v2h-1ZM31 20h1v2h-1Z'],
  ['#ff4d5e', 'M28 17h1v1h-1Z'],
];

export type Fame = 'hamster' | 'lostEye';
/** What everybody knows of a famous name. */
export const KEEPSAKES: Record<Fame, NonNullable<Look['keepsake']>> = {
  hamster: { beside: { picture: HAMSTER, x: 34, y: 21 } },
  lostEye: { face: LOST_EYE },
};
