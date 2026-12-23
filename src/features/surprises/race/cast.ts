import { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { drawRows } from '@/features/appearance/pixels/rows';
import { breathing, INK, type Pair } from './pictures';
import {
  CABBAGES, CRAB, GULL, HEN, SIREN, TOMATO,
} from './villagers';

const CHEST = {
  o: INK, b: '#a5663c', B: '#c98a55', d: '#7a4730', g: '#d9a441', G: '#ffe08a', w: '#fffaf0', k: INK, r: '#5a1226', t: '#e8607a',
};
const MIMIC: Pair = [
  drawRows([
    '..oooooooooooooooooooo..',
    '.ogBBBBBBBBBBBBBBBBBBgo.',
    '.ogbbwkbbbbbbbbbbwkbbgo.',
    '.ogddddddddddddddddddgo.',
    'oGggggggggggggggggggggGo',
    '.owwowwowwowwowwowwowwo.',
    '..o.oo.oo.oo.oo.oo.oo...',
    '..orrrrrrrrrrrrrrrrrro..',
    '..orrrrrrtttttrrrrrrro..',
    '.owoowoowtttttoowoowoo..',
    '.owwowwowtttttowwowwowo.',
    'oGgggggggtttttggggggggGo',
    '.ogBbbbbbbtttbbbbbbbbgo.',
    '.ogbbbbbbbbbbbbbbbbbbgo.',
    '.ogddddddddddddddddddgo.',
    '.oooooooooooooooooooooo.',
  ], CHEST),
  drawRows([
    '........................',
    '........................',
    '........................',
    '........................',
    '..oooooooooooooooooooo..',
    '.ogBBBBBBBBBBBBBBBBBBgo.',
    '.ogbbwkbbbbbbbbbbwkbbgo.',
    '.ogddddddddddddddddddgo.',
    'oGggggggggggggggggggggGo',
    '.owwowwowwowwowwowwowwo.',
    '.oowoowoowtttwoowoowoo..',
    'oGgggggggttttggggggggGo.',
    '.ogBbbbbbbtttbbbbbbbbgo.',
    '.ogbbbbbbbbbbbbbbbbbbgo.',
    '.ogddddddddddddddddddgo.',
    '.oooooooooooooooooooooo.',
  ], CHEST),
];

/** A cube of jelly, with what is left of the last one who touched it. */
function drawCube() {
  const cube = new PixelGrid(23, 22);
  cube.rect(0, 0, 23, 22, '#1f5a4a');
  cube.rect(1, 1, 21, 20, '#4fcf9f');
  cube.rect(1, 1, 21, 2, '#a5f5d4');
  cube.rect(1, 1, 2, 20, '#7fe6c0');
  cube.rect(19, 4, 3, 17, '#36ab84');
  cube.rect(1, 18, 21, 3, '#36ab84');
  cube.stamp(drawRows(['.wwwww.', 'wwwwwww', 'wkkwkkw', 'wkkwkkw', 'wwwkwww', '.wwwww.', '.w.w.w.'], { w: '#e8fff4', k: '#1f5a4a' }), 5, 6);
  cube.rect(15, 9, 2, 7, '#e8fff4');
  cube.rect(13, 14, 6, 1, '#e8fff4');
  return breathing(cube, 17);
}

const NIGHT_WINGS = {
  o: INK, b: '#7a5aa6', e: '#ffd45e', w: '#ffffff',
};
const BAT: Pair = [
  drawRows(['oo...........oo', 'obo..o...o..obo', 'obboobbbbboobbo', '.obbbbebebbbbo.', '..obbbbbbbbbo..', '...oobwbwboo...', '.....ooooo.....'], NIGHT_WINGS),
  drawRows(['.....o...o.....', '...oobbbbboo...', '.oobbbebebbboo.', 'obbbbbbbbbbbbbo', 'obboobwbwboobbo', 'obo..ooooo..obo', 'oo...........oo'], NIGHT_WINGS),
];

const STUMP = drawRows([
  '....oooooooooooooo....',
  '..oollyllllllyyllloo..',
  '.ollyyoooooooooyylllo.',
  '.olyyollllllllloyyllo.',
  '.ollyyoooooooooyylllo.',
  '..obollllllllllllobo..',
  '..obbbdbbbbbdbbbdbbo..',
  '..obbbdbbdbbdbbbdbbo..',
  '..obbbdbbdbbdbbbbbbo..',
  '..obbbbbbdbbbbbdbbbo..',
  '.oobbdbbbdbbdbbdbbboo.',
  'obbbbdbbbbbbdbbbbbbbbo',
  'oooooooooooooooooooooo',
], {
  o: INK, l: '#e3b679', y: '#c08d55', b: '#7d5138', d: '#5a3829',
});

const WOLF = drawRows([
  '..o...o.....................',
  '..oo.ooo....................',
  '..ogoggggo.................o',
  '.oggggggggo.............oogo',
  'oeeggggggggooooooooo..oogggo',
  'oeegggggggggggggggggoogggoo.',
  'kggggggggggggggggggggggoo...',
  'owowowggggggggggggggggo.....',
  '.ooooowwggggggggggggggo.....',
  '......owwwgggggggggggo......',
  '.......owwwwwwwwggggggo.....',
  '.......oggooooooogggoggo....',
  '.......ogo......oggo.oggo...',
  '......oggo......oggo..oggo..',
  '......oooo......oooo..oooo..',
], {
  o: INK, g: '#7f8aa6', w: '#e8ecf5', e: '#ffd45e', k: INK,
});

const MUSHROOM = drawRows([
  '......oooooooo......',
  '....oorrrrrrrroo....',
  '..oorrwwrrrrrrrroo..',
  '.orrrrwwrrrrwwrrrro.',
  '.orrrrrrrrrrwwrrrro.',
  'orrrwwrrrrrrrrrrwrro',
  'orrrwwrrrwwrrrrrrrro',
  'odrrrrrrrwwrrrrrrrdo',
  'oddddddddddddddddddo',
  '.oooooppppppppooooo.',
  '.....opkppppkpo.....',
  '.....opkppppkpo.....',
  '.....opppkkpppo.....',
  '....opppppppppqo....',
  '....oppppppppqqo....',
  '....oooooooooooo....',
], {
  o: INK, r: '#d8354a', d: '#9c2238', w: '#fff6ea', p: '#f3dfc2', q: '#cdb08c', k: INK,
});

const FIRE_BLUE = {
  o: '#1c3f86', b: '#4fa3f2', l: '#a9e0ff', w: '#ffffff', k: INK,
};
const WISP: Pair = [
  drawRows(['.....o.....', '....obo....', '...obbo.o..', '..obbboobo.', '.obblbbbbo.', '.obllllbbo.', 'obllwwllbbo', 'oblwkwkwlbo', 'oblwkwkwlbo', 'obllwwwllbo', '.obbllbbbo.', '..ooooooo..'], FIRE_BLUE),
  drawRows(['......o....', '.....obo...', '..o.obbo...', '.obooobbo..', '.obbbblbbo.', '.obbllllbo.', 'obbllwwllbo', 'oblwkwkwlbo', 'oblwkwkwlbo', 'obllwwwllbo', '.obbbllbbo.', '..ooooooo..'], FIRE_BLUE),
];

const KOBOLD = drawRows([
  's....o....o.......',
  'ss..oho..oho......',
  'ss..ohooooho......',
  'os..orrrrrrro.....',
  '.o.orrrrrrrrro....',
  '.o.orewrrewrro....',
  '.oorrekrrekrro....',
  '.orrrrrrrrrrro....',
  '.orkrrrrrrrro.....',
  '.oorrwrwrwroo.....',
  '.o.ooooooooo......',
  '.oorbbbbbbro..oo..',
  '.orrobbbbbroo.oro.',
  '.oo.obbbbborrooro.',
  '.o..ogggggorrrro..',
  '.o..orrrrrrooo....',
  '.o..orroorro......',
  '.o..orro.orro.....',
  '.o.orrro.orrro....',
  '.o.ooooo.ooooo....',
], {
  o: INK, r: '#c8673a', h: '#f0dcb4', e: '#ffd45e', w: '#fff6ea', k: INK, b: '#5a7f4a', g: '#d9a441', s: '#cfd6e2',
});

const PAGES = {
  o: INK, c: '#7d2f8f', C: '#a552b8', p: '#f4e6c8', l: '#b59b76', e: '#ff5a4a',
};
const BOOK: Pair = [
  drawRows(['oo.............oo', 'occo.........occo', 'opppoo.....oopppo', '.oppppoo.oopppo..', '..oplpppoppplpo..', '..oppeppopeppo...', '..ooppppopppoo...', '....ooocCcooo....', '.......ooo.......'], PAGES),
  drawRows(['.................', '..ooooo...ooooo..', '.oppppppoppppppo.', 'opplllppopplllppo', 'oppeepppopppeeppo', 'opppppppopppppppo', 'occcccccCccccccco', '.ooooooooooooooo.', '.................'], PAGES),
];

const FIRE = {
  o: '#8a1f1a', r: '#dd4a1f', a: '#f9902e', y: '#ffd45e', w: '#fff6c2',
};
const FLAME: Pair = [
  drawRows(['......o.......', '.....oro......', '....orro..o...', '..o.orrro.oo..', '..oorrrroorro.', '.orrrraarrrro.', '.orraaaaarrro.', 'orraayyaaarrro', 'orraayyyyaarro', 'orraayyyyaarro', 'oraayywwyyaaro', 'oraayywwyyaaro', '.oraayyyyaaro.', '..oooooooooo..'], FIRE),
  drawRows(['.......o......', '..o...oro.....', '.oro..orro....', '.orroorrro.o..', '..orrrrrroor..', '.orrrraarrrro.', '.orrraaaaarro.', 'orrraaayyaarro', 'orraayyyyaarro', 'orraayyyyaarro', 'oraayywwyyaaro', 'oraayywwyyaaro', '.oraayyyyaaro.', '..oooooooooo..'], FIRE),
];

/** What the runner meets. A flying one is only dangerous to who jumps. */
export type FoeName = HoleName | 'mimic' | 'cube' | 'bat' | 'hen' | 'cabbages' | 'tomato' | 'stump' | 'wolf' | 'mushroom' | 'wisp' | 'crab' | 'siren' | 'gull' | 'kobold' | 'flame' | 'book';
/** What one falls into. */
export type HoleName = 'pit' | 'well' | 'quicksand' | 'lava';

export const FOE_PICTURES: Record<Exclude<FoeName, HoleName>, Pair> = {
  mimic: MIMIC,
  cube: drawCube(),
  bat: BAT,
  hen: HEN,
  cabbages: CABBAGES,
  tomato: TOMATO,
  stump: [STUMP, STUMP],
  wolf: breathing(WOLF, 10),
  mushroom: breathing(MUSHROOM, 14),
  wisp: WISP,
  crab: CRAB,
  siren: SIREN,
  gull: GULL,
  kobold: breathing(KOBOLD, 14),
  book: BOOK,
  flame: FLAME,
};

/** The bottom of each hole. */
export const HOLES: Record<HoleName, { dark: string; light: string; isLiquid?: true; rim?: string }> = {
  pit: { dark: '#15111f', light: '#8d86ad' },
  well: {
    dark: '#22548f', light: '#a9e0ff', isLiquid: true, rim: '#cfc6c9',
  },
  quicksand: { dark: '#a8703a', light: '#dba85e', isLiquid: true },
  lava: { dark: '#dd4a1f', light: '#ffd45e', isLiquid: true },
};
