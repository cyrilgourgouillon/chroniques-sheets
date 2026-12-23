import { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { drawRows } from '@/features/appearance/pixels/rows';
import { breathing, INK, type Pair } from './pictures';

/** Rows drawn up to their last mark, and completed with nothing. */
const drawn = (width: number, rows: readonly string[], colors: Record<string, string>) => drawRows(rows.map((row) => row.padEnd(width, '.')), colors);
/** Half of what looks straight ahead. */
const mirrored = (halves: readonly string[], colors: Record<string, string>) => drawRows(halves.map((half) => half + [...half].reverse().join('')), colors);

export const HEN = breathing(drawn(17, [
  '...rr',
  '..orrro......oo',
  '..owwwo....oowwo',
  '.owkwwo...owwwwo',
  'yywwwwwo.owwwwo',
  '.orwwwwwowwwwwo',
  '..orwwwwwwwwwwo',
  '..owwwwwggwwwwo',
  '..owwwwggggwwo',
  '...owwwwgggwwo',
  '....oowwwwwoo',
  '......ooooo',
  '......yo.yo',
  '.....yyoyyo',
], {
  o: INK, w: '#fffaf0', g: '#d9cbb4', r: '#d8354a', y: '#f0a530', k: INK,
}), 10);

/** A cart full of them, and somebody somewhere who cares a great deal. */
function drawCabbages(hop: 0 | 1) {
  const cart = new PixelGrid(28, 21);
  const ball = (centerX: number, centerY: number) => cart.fill(centerX - 5, centerY - 5, 11, 11, (x, y) => {
    const far = Math.hypot(x - centerX, y - centerY);
    if (far > 4.4) return null;
    if (far > 3.5) return '#1f4a2c';
    if (x === centerX || (y - centerY === Math.abs(x - centerX) - 1)) return '#d6f2a6';
    return x < centerX ? '#93d068' : '#6db350';
  });
  for (const [x, y, own] of [[9, 5, 0], [16, 4, 1], [5, 8, 1], [12, 8, 0], [19, 8, 0], [23, 7, 1]] as const) ball(x, y - (own === hop ? 0 : 1) + 1);
  cart.rect(1, 10, 25, 7, INK);
  cart.rect(2, 11, 23, 2, '#c98a55');
  cart.rect(2, 14, 23, 2, '#a5663c');
  cart.rect(2, 13, 23, 1, '#7a4730');
  for (const x of [2, 13, 24]) cart.rect(x, 11, 1, 5, '#7a4730');
  cart.rect(25, 11, 3, 1, INK);
  for (const middle of [7, 19]) {
    cart.fill(middle - 4, 12, 9, 9, (x, y) => {
      const far = Math.hypot(x - middle, y - 16);
      if (far > 4.4) return null;
      if (far > 3.4) return INK;
      return far < 1.2 || x === middle || y === 16 ? '#5a3829' : '#d9a441';
    });
  }
  return cart;
}
export const CABBAGES: Pair = [drawCabbages(0), drawCabbages(1)];

/** Thrown by somebody who did not like the show. */
const TOMATO_AHEAD = drawn(17, [
  '....g.g',
  '..oogggoo......',
  '.orrgrgrro..w',
  'orwrrrrrrro...w.w',
  'orwrrrrrrro',
  'orrrrrrrrdo..w.w',
  'orrrrrrrrdo',
  '.orrrrrddo...w.w',
  '..oorddoo',
  '....ooo',
], {
  o: INK, r: '#e2412f', w: '#ffffff', d: '#a8241f', g: '#4f9a3f',
});
const TOMATO_OVER = drawn(17, [
  '....ooo',
  '..oorrroo....w.w',
  '.orwwrrrdo',
  'orwrrrrrddo..w.w',
  'orrrrrrrrdo',
  'orrrrrrrrdo...w.w',
  'orrrrrrrrdo',
  '.orrgrgrdo..w',
  '..oogggoo',
  '....g.g',
], {
  o: INK, r: '#e2412f', w: '#ffffff', d: '#a8241f', g: '#4f9a3f',
});
export const TOMATO: Pair = [TOMATO_AHEAD, TOMATO_OVER];

const SHELL = {
  o: INK, r: '#e2563c', R: '#ff8f6a', w: '#ffffff', k: INK, d: '#a83226',
};
export const CRAB: Pair = [
  mirrored([
    '..ooo.......',
    '.orroo......',
    'orro.oo.....',
    'orrooro..oo.',
    'orrrrro.owwo',
    '.orrro..okwo',
    '..oro...oroo',
    '..orro.ooroo',
    '...orooRRRRR',
    '....orRrrrrr',
    '....orrrrrrr',
    '...oorrkrrrr',
    '..orordrkkkk',
    '.oro.orddddd',
    '.oo.oo.ooooo',
    '....o.......',
  ], SHELL),
  mirrored([
    '............',
    '..oooo......',
    '.orrrro.....',
    'oroooooo.oo.',
    'orrrrro.owwo',
    '.orrro..okwo',
    '..oro...oroo',
    '..orro.ooroo',
    '...orooRRRRR',
    '....orRrrrrr',
    '....orrrrrrr',
    '...oorrkrrrr',
    '..orordrkkkk',
    '..oroorddddd',
    '...oo.oooooo',
    '..oo........',
  ], SHELL),
];

const SINGER = drawn(24, [
  '.........ooooooo',
  '........ohhhhhhho',
  '.......ohhhhhhhhho',
  '.......ohssshhhhho',
  '.......oskssshhhho',
  '.......oskssshhhho',
  '.......osssssshhho',
  '........omssohhhhho',
  '.......ooossohhhhho',
  '......ossssssohhhho',
  '......osoccccsohhho',
  '......osoccccsohhho',
  '.......oossssso.ohho',
  '.oo.....ottttto..oo',
  'otto...otttTttto',
  'otTto.ottttttTtto',
  '.ottoottTtttTttto',
  '..otttttttTttttto',
  '...oottTttttttoo',
  '..ooggoooooooggoo',
  '.oggGGggggggggGgoo',
  'oggGGggggggGGggggdo',
  'ogggggggdggggggdggdo',
  'ooooooooooooooooooooo',
], {
  o: INK, h: '#d8503f', s: '#f3cda5', k: INK, m: '#8a1f3a', c: '#8a5fc0', t: '#2fa39a', T: '#7fe0cf', g: '#7d7f96', G: '#aeb1c6', d: '#565870',
});
const NOTE = drawRows(['.xxx', '.x.x', '.x.x', 'xx.x', 'xxxx', '..xx'], { x: '#ffffff' });
/** Her song goes out with every other picture. */
function drawSiren(): Pair {
  const [, breath] = breathing(SINGER, 12);
  const song = SINGER.crop(0, 0, SINGER.width, SINGER.height);
  song.stamp(NOTE, 1, 4);
  return [song, breath];
}
export const SIREN = drawSiren();

const FEATHERS = {
  o: INK, w: '#ffffff', g: '#aab4c8', y: '#f0a530', k: INK,
};
export const GULL: Pair = [
  drawn(19, [
    '......oo',
    '......owoo',
    '..ooo..owwoo',
    '.owkwo.owwwgo',
    'yywwwoowwwwggo.oo',
    'y.owwwwwwwwwggowwo',
    '...owwwwwwwwwwwoo',
    '....oowwwwwwooo',
    '......oooooo',
    '',
    '',
  ], FEATHERS),
  drawn(19, [
    '',
    '',
    '..ooo',
    '.owkwooooooo',
    'yywwwwwwwwwwoo.oo',
    'y.owwwwwwwwwwwowwo',
    '...owwwwwwwwwwwoo',
    '....oowwwwggooo',
    '......owwwggo',
    '.......oowwo',
    '.........oo',
  ], FEATHERS),
];
