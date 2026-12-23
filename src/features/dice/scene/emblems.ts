import { STAR } from '@/shared/ui/common/logoShapes';
import type { DiceSetId } from '../model/diceSets';

/** Drawn on a grid of 48, in the ink of the numerals. */
export interface Emblem {
  path: string;
  /** Traced with a pen of this width, instead of filled. */
  pen?: number;
}

/** The same strokes, six times around the middle. */
const sixfold = (...points: readonly (readonly [x: number, y: number])[]) => Array.from({ length: 6 }, (_, turn) => {
  const [cos, sin] = [Math.cos((turn * Math.PI) / 3), Math.sin((turn * Math.PI) / 3)];
  return points.map(([x, y], index) => `${index ? 'L' : 'M'}${(24 + x * cos - y * sin).toFixed(1)} ${(24 + x * sin + y * cos).toFixed(1)}`).join('');
}).join('');

/** The web of a spider that was left in peace: its spokes, and what hangs from one to the next. */
const SPOKES = 8;
const spoke = (index: number, reach: number) => [24 + Math.cos(((index + 0.5) / SPOKES) * Math.PI * 2) * reach, 24 + Math.sin(((index + 0.5) / SPOKES) * Math.PI * 2) * reach].map((place) => place.toFixed(1)).join(' ');
const WEB = [
  ...Array.from({ length: SPOKES }, (_, index) => `M24 24L${spoke(index, 24)}`),
  ...[8, 14.5, 21].map((reach) => `M${spoke(0, reach)}${Array.from({ length: SPOKES }, (_, index) => `Q${spoke(index + 0.5, reach * 0.74)} ${spoke(index + 1, reach)}`).join('')}`),
].join('');

const STAR_OF_SEVEN = `${Array.from({ length: 7 }, (_, point) => `${point ? 'L' : 'M'}${(24 + Math.sin((point * 3 * Math.PI * 2) / 7) * 21).toFixed(1)} ${(24 - Math.cos((point * 3 * Math.PI * 2) / 7) * 21).toFixed(1)}`).join('')}Z`;

const disc = (x: number, y: number, radius: number) => `M${x} ${y - radius}A${radius} ${radius} 0 1 0 ${x + 0.01} ${y - radius}Z`;

/** The balls as they wait for the first stroke. */
const RACK = [1, 2, 3, 4].flatMap((count, row) => Array.from({ length: count }, (_, index) => disc(24 + (index - (count - 1) / 2) * 11, 9 + row * 9.6, 4.9))).join('');

/** What stands for the 20 on the d20 of each set. The result is always written beside the dice. */
export const EMBLEMS: Record<DiceSetId, Emblem> = {
  gems: { path: STAR },
  // A flame.
  ember: { path: 'M26 1C27 12 40 17 40 31C40 40 33 46.5 24 46.5S8 40 8 31C8 23 13 19 16 13C17.5 18 19 20 21.5 21C25 16 23.5 8 26 1ZM24.5 27C24 32 18 33.5 18 38.5C18 42 20.5 43.8 24 43.8S30 42 30 38.5C30 34 26 32 24.5 27Z' },
  // The crown on top of the hoard.
  dragon: { path: `M5 35V13L15 23L24 7L33 23L43 13V35ZM5 38.5H43V43.5H5Z${disc(24, 5, 3)}${disc(5, 11, 2.6)}${disc(43, 11, 2.6)}` },
  // The head of an arrow.
  obsidian: { path: 'M24 1L35 18L39 31L30 33L28 38L32 44L24 47L16 44L20 38L18 33L9 31L13 18ZM24.5 8L19 19L23 31L28 18Z' },
  bone: { path: `M24 3C12 3 4 11 4 22C4 29 7.5 33 13 35.5V44H35V35.5C40.5 33 44 29 44 22C44 11 36 3 24 3Z${disc(15.5, 22.5, 5.6)}${disc(32.5, 22.5, 5.6)}M24 28L20.5 34H27.5ZM18.6 38.5H20.6V44H18.6ZM23 38.5H25V44H23ZM27.4 38.5H29.4V44H27.4Z` },
  frost: { path: `${sixfold([0, 0], [0, -22])}${sixfold([-6.5, -20], [0, -13.5], [6.5, -20])}`, pen: 4 },
  // The moon and its star.
  night: { path: 'M27 3C15 4 6 13 6 25C6 37 15 46 27 46C34 46 40 43 43 37C40 38.5 37 39 34 39C24 39 16 32 16 21C16 13 20 6 27 3ZM34 9L36.5 16.5L44 19L36.5 21.5L34 29L31.5 21.5L24 19L31.5 16.5Z' },
  steel: { path: `M24 -2L30.5 7V29H17.5V7ZM23 6L21.5 9V29H23ZM7 29.5H41V35.5H7ZM20.5 36H27.5V42H20.5Z${disc(24, 45, 4.2)}` },
  // The time that is left.
  fate: { path: 'M9 3H39V8.5H36.5C36.5 16.5 31 20.5 27.5 24C31 27.5 36.5 31.5 36.5 39.5H39V45H9V39.5H11.5C11.5 31.5 17 27.5 20.5 24C17 20.5 11.5 16.5 11.5 8.5H9ZM15.5 8.5C15.5 14.5 20 18 24 21.5C28 18 32.5 14.5 32.5 8.5ZM24 26.5C20 30 15.5 33.5 15.5 39.5H32.5C32.5 33.5 28 30 24 26.5ZM24 31.5L30 39.5H18ZM18.5 12H29.5L24 18Z' },
  // Follow the white rabbit.
  code: { path: `M16.5 21C11 14 9 4 13.5 2C18 0.5 21 9 22 17.5C23.2 17.2 24.8 17.2 26 17.5C27 9 30 0.5 34.5 2C39 4 37 14 31.5 21C36.5 24 39 28.5 39 34C39 41.5 32.5 46 24 46S9 41.5 9 34C9 28.5 11.5 24 16.5 21Z${disc(17.5, 31, 2.9)}${disc(30.5, 31, 2.9)}M24 40L20.8 36.5H27.2Z` },
  billiards: { path: RACK },
  // The lily of the old windows.
  glass: { path: 'M24 1C28.5 7.5 31.5 13 31.5 18C31.5 22.5 28.5 26 27.5 30H20.5C19.5 26 16.5 22.5 16.5 18C16.5 13 19.5 7.5 24 1ZM18 30C17.5 21 13.5 14 8 14C3 14 1 18.5 2.5 23C4 27 8.5 27 9.5 23.5C11.5 25 12 27 12 30ZM30 30C30.5 21 34.5 14 40 14C45 14 47 18.5 45.5 23C44 27 39.5 27 38.5 23.5C36.5 25 36 27 36 30ZM10 31.5H38V35.5H10ZM20.5 37H27.5C28 40 30 42 33 44C28.5 45 26 44.5 24 47C22 44.5 19.5 45 15 44C18 42 20 40 20.5 37Z' },
  // See `PIXEL_EMBLEM`: a heart, on the grid of the matter.
  pixels: { path: '' },
  // Folded in the margin of a lesson.
  paper: { path: 'M4 25L45 5L33 41L21 30ZM45 5L21 30L20 43L27 35.5M4 25L21 30', pen: 4.4 },
  // The star of its circle: seven branches, in one line that never lifts.
  phylactery: { path: `${STAR_OF_SEVEN}M24 2A22 22 0 1 0 24.01 2Z`, pen: 2.3 },
  // An opal is also called a cat’s eye. This one left its paw.
  opal: { path: 'M24 23C17 23 10 31 10 37.5C10 43 14.5 44.5 18.5 43C21.5 42 26.5 42 29.5 43C33.5 44.5 38 43 38 37.5C38 31 31 23 24 23ZM16.5 4A4.6 6.8 0 1 0 16.510 4ZM31.5 4A4.6 6.8 0 1 0 31.510 4ZM6.5 14A4.3 6.2 0 1 0 6.510 14ZM41.5 14A4.3 6.2 0 1 0 41.510 14Z' },
  // A bowl for tea, and the crack that made it precious.
  kintsugi: { path: 'M3 12H45C45 27 38 36 31 38.5V44H17V38.5C10 36 3 27 3 12ZM26.5 12L20 20.5L27.5 26L21.5 38.5H25L32.5 25L25 19.5L30.5 12Z' },
  // A cube, and what it has just swallowed.
  jelly: { path: `M24 1.5L44 11.5L24 21.5L4 11.5ZM2.5 15L22.3 24.9V46.5L2.5 36.5ZM45.5 15L25.7 24.9V46.5L45.5 36.5Z${disc(10.5, 26.5, 2.7)}${disc(16, 36, 1.9)}M31 38.5L30 36L32.4 34.8L37.6 28.6L37 26L39.6 25.4L41 27.6L43 28.4L42 30.8L39.6 30.8L34.4 37L35 39.4L32.6 40.4Z` },
  // Nobody has touched it for a long time.
  forgotten: { path: WEB, pen: 2.5 },
  // The last spark, before the sun is gone: astronomers call it the diamond ring.
  eclipse: { path: `${disc(22, 26, 19)}${disc(22, 26, 14.8)}M37 0L39.4 9.6L48 12L39.4 14.4L37 24L34.6 14.4L26 12L34.6 9.6Z` },
};

/** Seven squares wide, like a numeral of two digits. */
export const PIXEL_EMBLEM = ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'];
