import { PixelGrid } from './PixelGrid';
import { drawRows } from './rows';

/** Its scales, then the skin of the near wing and of the far one, which let the light through. */
interface Hide { o: string; m: string; f: string }

const BODY = [
  '..............................o..o....',
  '..............................oo.oo...',
  '.............................ooooooooo',
  '............................oooooo.ooo',
  'o......................oooooooo.......',
  'oo..................oooooooooo........',
  'ooo..........oooooooooooooooo.........',
  '.oo.......oooooooooooooooooo..........',
  '..oo....ooooooooo.oooooooo............',
  '...ooooooooo......oo..oo..............',
  '....ooooo..........oo..oo.............',
];
const BODY_TOP = 7;

const WINGS: readonly (readonly [top: number, rows: readonly string[]])[] = [
  [0, [
    '..........o...........................',
    '..........oo..........o...............',
    '.........ommo.........oo..............',
    '.........ommmo.......offo.............',
    '........ommomoo.....offfo.............',
    '........ommommoo....offffo............',
    '.......ommoommmoo..offoffo............',
    '.......omo.ommomoo.offoffo............',
    '......oo...ommommmooffoffo............',
    '......o....omo.ommmooffofo............',
    '..........oo...omommmoofo.............',
    '..........o....oo.ommmooo.............',
    '...............o..oooooo..............',
  ]],
  [7, [
    '..........oooooo......................',
    '........oommmmmmoooo..................',
    '.......oomoommmmmmmmoo................',
    '......oo.oo..oommmommmoo..............',
    '......o.......oo.oommmmmoo............',
    '..............o...ooooooo.............',
  ]],
  [13, [
    '.................oooooo...............',
    '................ommmmmmo..............',
    '...............ommmommmo..............',
    '..............ommmoommo...............',
    '.............ommmo.ommo...............',
    '............ommoo.ommo................',
    '............omo..ommo.................',
    '...........oo....omo..................',
    '...........o.....oo...................',
    '.................o....................',
  ]],
];

/** Its wings up, level, then down. */
export const dragonIn = (hide: Hide) => WINGS.map(([top, wings]) => {
  const picture = new PixelGrid(38, 23);
  picture.stamp(drawRows(BODY, { ...hide }), 0, BODY_TOP);
  picture.stamp(drawRows(wings, { ...hide }), 0, top);
  return picture;
});

/** Far above, in the blue of the distance. */
export const DRAGON = dragonIn({ o: '#2a4462', m: '#4a6e94', f: '#7097b8' });
