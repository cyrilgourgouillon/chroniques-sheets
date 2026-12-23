import { INK } from './layers';
import { PixelGrid } from './PixelGrid';
import { drawRows } from './rows';

/** Black and tan. The coat of a yorkshire, `k` with its sheen and its shade, and the brown head of a jack russell. */
const FUR = {
  o: INK,
  k: '#554a5e',
  s: '#9085a0',
  d: '#42394a',
  b: '#a8652f',
  t: '#d99a58',
  l: '#f0c48a',
  e: '#6b4229',
  f: '#8a5732',
  n: '#1c1419',
  w: '#ffffff',
  p: '#ee7f8c',
};

/** The ear is folded, and its tip swings. */
const head = (...jaw: readonly [string, string, string]) => (...eyes: readonly [string, string]) => [
  '.....ooooooo...',
  '....obbbofffoo.',
  '...obbbboeeeeeo',
  '...obbbboeeeeeo',
  ...eyes,
  'ontttbbbbboo...',
  ...jaw,
];
const SHUT = head('olttttbbbbbko..', '.olllttbbbkkko.', '..oloootttkkko.');
const PANTING = head('olttttbbbbbko..', '.oootttbbbkkko.', '..oppolttkkko..');
const OPEN_EYES = ['ooobwobbboeeeo.', 'onntoobbbboeeo.'] as const;
const CLOSED_EYES = ['ooobbbbbboeeeo.', 'onntoobbbboeeo.'] as const;
const AWAKE = SHUT(...OPEN_EYES);
const BLINKING = SHUT(...CLOSED_EYES);
const PLEASED = PANTING(...OPEN_EYES);

/** Long silk that falls from the back, almost to the ground. */
const BODY = [
  '......ooooooooooo...',
  '.....osssssssssskoo.',
  '....otkskdkskdkskdko',
  '....ottkskdkskdkskko',
  '....otttkskdkskdkkdo',
  '....ottkkskdkskdkkko',
  '....ottkkskdkskdkkdo',
  '.....otokskokskokdo.',
];
const STEPS = [
  ['.....otto.oo.ootto..', '.....olto.....olto..', '.....oooo.....oooo..'],
  ['......otto..otto....', '.....olto....olto...', '.....ooo.....ooo....'],
];
const SEATED = [
  '.....ooooooo.....',
  '....ottksssskoo..',
  '....ottkskdkssko.',
  '....otttkskdkksko',
  '....otttkkskdkkso',
  '....ottokkskdkkdo',
  '....ottokkskkdkko',
  '....ottokskkdkkdo',
  '....ottokskdkkkko',
  '....oltolttlkdko.',
  '....oooooooooooo.',
];
/** Short, in a tuft, and never still. */
const TAILS = [
  ['.ooo.', 'oksko', 'osdko', 'okso.', 'okko.'],
  ['..ooo', '.okso', 'oksdo', 'oksko', 'okko.'],
];

const [WIDTH, HEIGHT] = [24, 19];

/** Every pose has the same size, its feet on the last row, and looks to the left. */
function pose(...parts: readonly (readonly [rows: readonly string[], left: number, top: number])[]) {
  const picture = new PixelGrid(WIDTH, HEIGHT);
  parts.forEach(([rows, left, top]) => picture.stamp(drawRows(rows, FUR), left, top));
  return picture;
}

const seated = (face: readonly string[], raised = 0) => TAILS.map((tail, beat) => pose([tail, 17 + beat, 11 + beat * 2], [SEATED, 2, 8], [face, 1, 1 - raised]));

/** A small terrier that comes to see what the noise is about. */
export const drawDog = () => ({
  trotting: STEPS.map((legs, step) => pose([TAILS[step], 17 + step, 5], [[...BODY, ...legs], 3, 8], [AWAKE, 0, 1 + step])),
  sitting: seated(AWAKE),
  blinking: seated(BLINKING),
  pleased: seated(PLEASED, 1),
});
