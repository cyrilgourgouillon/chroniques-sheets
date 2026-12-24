import { INK } from '@/features/appearance/pixels/layers';
import { mix, rgb } from '@/features/appearance/pixels/color';
import type { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { drawRows } from '@/features/appearance/pixels/rows';
import { isWoven } from '@/shared/utils/weave';
import { painted, STRIP } from './strip';

const PAINTS = {
  o: INK, r: '#d8354a', R: '#ff7a6a', h: '#2f7a52', H: '#57b07c', s: '#f0bf94', S: '#d3966c', m: '#8a4a26', w: '#fffaf0', c: '#6a3f9c', C: '#9468c8', d: '#472a70', y: '#ffd45e', b: '#5a3626', B: '#7d4e35', l: '#a5663c', L: '#e0a868', k: '#fff1c4', p: '#7a2030',
};
const draw = (...rows: readonly string[]) => drawRows(rows, PAINTS);
/** The hat, with its feather. It nods at the end of each verse. */
const hat = [
  '.............rr...',
  '...........rrRr...',
  '....oooooorRRro...',
  '...ohHHhhhrRrho...',
  '..ohHhhhhhhrhhho..',
  '.oohhhhhhhhhhhhoo.',
  'oyyyyyyyyyyyyyyyyo',
  '.oooooooooooooooo.',
];
const face = (...mouth: readonly string[]) => [
  '...omsssssssmo....',
  '...omsossosssmo...',
  '...osssssSssso....',
  ...mouth,
];
const SINGING = draw(...hat, ...face('...osmmmmmmso.....', '....ossppsso......', '....omsppsmo......', '.....ommmmo.......'));
const SMIRKING = draw(...hat, ...face('...osmmmmmmso.....', '....osssspso......', '....omsssmo.......', '.....ommmo........'));
const BODY = draw(
  '....oowwwwoo....',
  '..oodcwwwwcdoo..',
  '.odCccwwwwccCdo.',
  'odCCccyccycccCdo',
  'odCcccccccccccdo',
  'odccccyccyccccdo',
  '.oddccccccccddo.',
  '..obbbbyybbbbo..',
  '..odccccccccdo..',
  '..odcccoocccdo..',
  '...obBo..obBo...',
  '...obBo..obBo...',
  '..obbBo..obbBo..',
  '..oooooo.ooooo..',
);
const LUTE = draw(
  '...............oooo.',
  '..............oblbbo',
  '..ooooo.....ooLboooo',
  '.olLLLlo...oLLoo....',
  'olLLLLLlooooLo......',
  'olLLooLLLLLLo.......',
  'olLLooLLLLoo........',
  'olLLLLLlooo.........',
  '.olLLLlo............',
  '..ooooo.............',
);
const HAND = draw('oso', 'sso');
const NOTE = draw('..yy', '..yy', '..y.', 'yyy.', 'yy..');
const TOMATO = draw('.gg.', 'orro', 'rRrr', 'rrrr', '.rr.');

const FLOOR = 35;
/** Where the cords hold the curtains. */
const TIED = 23;
const LEFT = 58;
/** Somebody in the room has something to say about it, every now and then. */
const THROW = { every: 118, from: 62, lands: 74 };

const theatre = painted((picture) => {
  picture.rect(0, 0, STRIP.width, STRIP.height, '#1c1226');
  picture.fill(0, 0, STRIP.width, FLOOR, (x) => (Math.floor(x / 7) % 2 ? '#2b1a38' : '#33203f'));
  // The curtains, tied on both sides.
  picture.fill(0, 0, STRIP.width, FLOOR, (x, y) => {
    const fromEdge = Math.min(x, STRIP.width - 1 - x);
    const reach = y < TIED ? 21 + 13 * (1 - (y / TIED) ** 2) : 21 + (y - TIED) * 0.4;
    if (fromEdge > reach) return y < 6 ? ['#8a1f3a', '#b83048', '#d8475a', '#b83048'][Math.floor((x + (y > 3 ? 2 : 0)) / 2) % 4] : null;
    if (fromEdge > reach - 1) return '#4a1024';
    if (y === TIED || y === TIED + 1) return '#e7ba63';
    return ['#7a1a34', '#a12a42', '#c23a50', '#a12a42', '#8a1f3a'][Math.floor(fromEdge / 2) % 5];
  });
  picture.rect(0, 6, STRIP.width, 1, '#e7ba63');
  picture.fade(FLOOR, STRIP.height, ['#a56a42', '#7a4a30', '#54301f']);
  picture.rect(0, FLOOR, STRIP.width, 1, '#d99c63');
  for (let x = 5; x < STRIP.width; x += 17) picture.rect(x, FLOOR + 1, 1, STRIP.height - FLOOR, '#5f3b2c');
  // The light that follows whoever is brave enough to stand there.
  picture.fill(24, 7, 92, STRIP.height - 7, (x, y) => {
    const below = picture.at(x, y);
    const share = 1 - Math.abs(x - 70) / (10 + (y - 6) * 0.86);
    return below && share > 0 && isWoven(x, y, Math.min(1, share * 1.8)) ? mix(below, rgb('#ffe9b8'), 0.2) : null;
  });
});

/** The heads of the front row, which bob when it is funny. */
const CROWD = [[8, 5], [22, 4], [37, 5], [52, 4], [88, 5], [103, 4], [117, 5], [131, 4]] as const;

/** How long a verse lasts. Then the room laughs. */
const SINGS_FOR = 34;

/** Hat, tunic and lute, wherever they play. */
export function placeBard(picture: PixelGrid, tick: number, [left, feet]: readonly [number, number], { isSinging, ducks = false }: { isSinging: boolean; ducks?: boolean }) {
  const sway = isSinging ? [0, 0, 1, 1][Math.floor(tick / 3) % 4] : 0;
  picture.fill(left + 1, feet - 1, 17, 2, (x, y) => { const below = picture.at(x, y); return below && mix(below, rgb(INK), 0.4); });
  picture.stamp(BODY, left + 2, feet - BODY.height);
  picture.stamp(isSinging && Math.floor(tick / 3) % 2 === 0 ? SINGING : SMIRKING, left + sway, feet - 29 + (ducks ? 3 : 0));
  picture.stamp(LUTE, left + 1, feet - 13);
  picture.stamp(HAND, left + 4, feet - 10 + (isSinging ? tick % 2 : 0) * 2);
  picture.stamp(HAND, left + 13, feet - 11);
}

/** Whoever asks for it gets a song. */
export function drawBard(tick: number) {
  const picture = theatre();
  const isSinging = tick < SINGS_FOR;
  const now = tick % THROW.every;
  const ducks = now > THROW.lands - 5 && now < THROW.lands + 6;
  placeBard(picture, tick, [LEFT, FLOOR + 5], { isSinging, ducks });
  if (isSinging) {
    for (const [side, late] of [[0, 0], [1, 7], [0, 14], [1, 20]] as const) {
      const age = tick - late;
      if (age >= 0 && age < 15) picture.stamp(NOTE, (side ? LEFT + 22 : LEFT - 9) + Math.round(Math.sin(age * 0.6) * 2) + (side ? age : -age), 24 - age);
    }
  }
  // It misses, as always.
  if (now >= THROW.from && now < THROW.lands) {
    const way = (now - THROW.from) / (THROW.lands - THROW.from);
    picture.stamp(TOMATO, Math.round(120 - way * 96), Math.round(40 - way * 26 - Math.sin(way * Math.PI) * 9));
  } else if (now >= THROW.lands) {
    const slides = Math.min(9, Math.floor((now - THROW.lands) / 5));
    picture.dots('#ff5a48', [22, 14], [25, 13], [21, 16], [27, 16]);
    picture.rect(22, 13, 5, 4, '#e23c36');
    picture.rect(23, 16, 2, 2 + slides, '#c42a30');
  }
  const laughs = tick > SINGS_FOR - 10 && tick < SINGS_FOR + 26;
  for (const [x, size] of CROWD) {
    const hop = laughs && Math.floor((tick + x) / 2) % 2 ? 1 : 0;
    picture.fill(x - size, STRIP.height - size - 2 - hop, size * 2, size + 3 + hop, (column, y) => (Math.hypot(column - x + 0.5, (y - STRIP.height + 1 + hop) * 1.05) < size ? '#120a1a' : null));
  }
  return picture;
}
