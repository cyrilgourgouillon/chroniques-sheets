import { isWoven } from '@/shared/utils/weave';
import { sittingCat, type CatLook } from './cat';
import { mix, rgb, shaded } from './color';
import { DRAGON } from './dragon';
import { INK } from './layers';
import { PixelGrid } from './PixelGrid';
import { AT_REST, drawCharacter, type Look } from './portrait';
import { drawRows } from './rows';
import { SHARED_REST } from './camp';
import type { DaySight } from './sights';

const HALT = { width: 132, height: 64 };
/** With a friend, whatever is on the right moves aside, and a second stump makes a second table. */
const ASIDE = SHARED_REST.width - HALT.width;
const NEXT_SEAT = 60;
const GROUND = 42;
/** Where the drawing of the character is laid, and the first row that the stump hides. */
const GUEST = { left: 19, top: 17, hidden: 37 };
const DAYLIGHT = '#fff0b4';
const TABLE = { center: 43, top: 49, reach: 27 };

/** The bread comes up, is bitten, then goes back while the character chews. */
const BITTEN = 6;
const CHEWED = 26;
/** A loaf lasts as many bites. */
export const BITES = 4;

const CLOUDS = [[4, 5, 15], [40, 10, 11], [66, 3, 18], [92, 15, 12]] as const;
const MORE_CLOUDS = [[128, 6, 16], [170, 12, 11]] as const;

function sky(width: number) {
  const picture = new PixelGrid(width, HALT.height);
  picture.fade(0, GROUND, ['#4a8fd0', '#6fb2e2', '#a4d6ee', '#e4f0dc', '#fbe9b8']);
  return picture;
}

function drawClouds(picture: PixelGrid, tick: number) {
  for (const [start, y, width] of picture.width > HALT.width ? [...CLOUDS, ...MORE_CLOUDS] : CLOUDS) {
    const x = ((start + tick / 12 + 20) % (picture.width + 20)) - 20;
    const left = Math.floor(x);
    picture.rect(left + 3, y, width - 7, 1, '#ffffff');
    picture.rect(left + 1, y + 1, width - 3, 1, '#ffffff');
    picture.rect(left, y + 2, width, 1, '#f3fbff');
    picture.rect(left + 2, y + 3, width - 3, 1, '#bfe0f2');
  }
}

/** On the right, with the branch where birds like to sit. */
function oak() {
  const picture = new PixelGrid(HALT.width, HALT.height);
  picture.fill(106, 6, 22, 47, (x, y) => {
    const flare = y > 44 ? Math.round((y - 44) ** 1.5 * 0.32) : 0;
    const left = 111 - flare;
    const right = 123 + flare;
    if (x < left || x > right) return null;
    if (x === left || x === right) return INK;
    if (x < left + 3) return '#a9714c';
    if ((x * 3 + Math.floor(y / 4)) % 5 === 0) return '#5a372c';
    return x > right - 4 ? '#5f3b30' : '#83543c';
  });
  picture.fill(96, 21, 16, 6, (x, y) => {
    const middle = 24 - Math.round((112 - x) * 0.12);
    const depth = y - middle;
    if (Math.abs(depth) > 1) return null;
    return depth === -1 ? '#a9714c' : '#6b4332';
  });
  const leaves = [[102, 6, 11], [116, 3, 15], [128, 10, 13], [92, 2, 8], [110, 13, 8], [99, 17, 4]] as const;
  picture.fill(82, 0, 50, 27, (x, y) => {
    const depth = Math.max(...leaves.map(([left, top, reach]) => 1 - Math.hypot(x - left, (y - top) * 1.15) / reach));
    if (depth <= 0) return null;
    // Bunches of leaves, lit from the left.
    const light = (Math.sin(x * 0.9) + Math.sin(y * 1.3 + x * 0.4)) * 0.25 + (112 - x) * 0.012 + (9 - y) * 0.03;
    if (depth < 0.09) return '#1f4f37';
    if (isWoven(x, y, light + 0.1)) return '#9ccc52';
    return isWoven(x, y, light + 0.62) ? '#5c9f45' : '#357445';
  });
  return picture;
}

/** Hills, a glade and an old oak, in front of the sky. */
function land(width: number) {
  const picture = new PixelGrid(width, HALT.height);
  const aside = width - HALT.width;
  const hill = (base: number, rise: (x: number) => number, slope: string, crest: string) => picture.fill(0, 0, width, base, (x, y) => {
    const depth = y - Math.round(base - rise(x));
    if (depth < 0) return null;
    return depth < 2 && isWoven(x, y, depth ? 0.5 : 1) ? crest : slope;
  });
  hill(GROUND, (x) => 13 + 5 * Math.sin(x * 0.045 + 0.4) + 2 * Math.sin(x * 0.13), '#7fb6b0', '#a3d0c0');
  // A keep, far away.
  picture.rect(82, 19, 4, 9, '#93a9ba');
  picture.rect(85, 19, 1, 9, '#7a8fa6');
  picture.dots('#93a9ba', [82, 18], [84, 18]);
  picture.rect(78, 23, 4, 5, '#93a9ba');
  picture.dots('#93a9ba', [78, 22], [80, 22]);
  picture.set(83, 22, '#5d6f88');
  picture.rect(83, 14, 1, 4, '#7a8fa6');
  picture.rect(80, 14, 3, 2, '#d2605a');
  hill(GROUND + 1, (x) => 8 + 4 * Math.sin(x * 0.07 + 2.6), '#5da06c', '#8fc673');
  for (const [x, height] of [[-1, 17], [7, 12], [15, 15], [70, 11], [77, 14], [84, 10], ...(aside ? [[131, 12], [139, 16], [147, 11]] : [])]) {
    picture.fill(x - 5, GROUND - height, 11, height + 1, (column, y) => {
      const distance = Math.hypot((column - x) / 5, (y - (GROUND - height + 5)) / 5.5);
      if (distance < 1) return column > x && y < GROUND - height + 5 && (column + y) % 2 ? '#62a457' : '#3f8353';
      return Math.abs(column - x) < 1 && y > GROUND - height + 5 ? '#5a4438' : null;
    });
  }
  picture.fade(GROUND, HALT.height, ['#8cc85a', '#5fa650', '#3d8149']);
  for (let x = 1; x < width; x += 4) {
    picture.set(x, GROUND + ((x * 5) % 4), '#b5e072');
    picture.set(x + 2, GROUND + 7 + ((x * 3) % 13), '#4c944c');
  }
  for (const [left, y, petal] of [[8, 56, '#ffffff'], [13, 60, '#ffd75e'], [79, 48, '#ffffff'], [92, 58, '#f29ac0'], [99, 54, '#ffffff'], [104, 61, '#ffd75e']] as const) {
    const x = left > 20 ? left + aside : left;
    picture.dots(petal, [x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]);
    picture.set(x, y, petal === '#ffd75e' ? '#d9822b' : '#ffd75e');
  }
  // The shade of the oak on the grass.
  picture.fill(88 + aside, 46, 44, 12, (x, y) => {
    const below = picture.at(x, y);
    return below && Math.hypot((x - aside - 116) / 26, (y - 51) / 5) < 1 ? mix(below, rgb('#1c4a3c'), 0.45) : null;
  });
  picture.stamp(oak(), aside);
  return picture;
}

/** An old stump, broad enough for a meal. */
function drawTable(picture: PixelGrid, aside = 0) {
  const { top, reach } = TABLE;
  const center = TABLE.center + aside;
  picture.fill(center - reach - 3, top + 4, reach * 2 + 7, HALT.height - top - 4, (x, y) => {
    const edge = reach - 1 + (y > 59 ? (y - 59) * 1.4 : 0) - Math.abs(x - center + 0.5);
    if (edge < 0) return null;
    if (edge < 1) return INK;
    if ((x * 7 + Math.floor((y + x) / 6)) % 6 === 0) return '#4a2d28';
    if (x > center + 14) return '#96603f';
    return x < center - 12 ? '#553429' : '#734934';
  });
  picture.fill(center - reach, top, reach * 2, 9, (x, y) => {
    const distance = Math.hypot((x - center + 0.5) / reach, (y - top - 4) / 4.4);
    if (distance >= 1) return null;
    if (distance > 0.93) return y < top + 4 ? '#8a5a3c' : INK;
    // The rings of its years.
    return Math.floor(distance * 9) % 3 === 1 ? '#d9a56c' : '#f0c88c';
  });
  // A napkin under the bread.
  picture.fill(center - 15, top + 2, 19, 6, (x, y) => {
    const slide = y - top - 2;
    const column = x - (center - 13) + Math.floor(slide / 2);
    if (column < 0 || column > 15) return null;
    return (Math.floor(column / 2) + slide) % 2 ? '#f7efe2' : '#d8525a';
  });
}

const FOOD: Record<string, string> = {
  o: INK, c: '#c9793a', l: '#eba95a', h: '#ffd592', w: '#fff1cf', y: '#ffd35a', d: '#e0982f', m: '#8a5638', s: '#b87a4e', b: '#5f86a8', n: '#416383',
};
const LOAF = drawRows([
  '..ooooooooo..',
  '.ohhlohlohlo.',
  'olhlclhlclhlo',
  'occlcclcclcco',
  '.ooooooooooo.',
], FOOD);
const CHEESE = drawRows([
  '.....ooo.',
  '...ooyyyo',
  '.ooyyydyo',
  'oyyyyyyyo',
  'oddydddyo',
  'ooooooooo',
], FOOD);
const MUG = drawRows([
  '.oooooo..',
  'owwwwwwo.',
  'osmssmsoo',
  'osmssmo.o',
  'obbbbbboo',
  'osmssmso.',
  '.oooooo..',
], FOOD);

/** What is left of the loaf: each bite takes its share from the right, and shows the crumb. */
function loafAfter(bites: number) {
  const rest = LOAF.width - Math.round((LOAF.width / BITES) * bites);
  const picture = new PixelGrid(LOAF.width, LOAF.height);
  picture.fill(0, 0, LOAF.width, LOAF.height, (x, y) => {
    const edge = rest - (bites && y % 2 ? 1 : 0);
    if (x >= edge || !LOAF.at(x, y)) return null;
    return bites && x === edge - 1 ? FOOD.w : LOAF.at(x, y);
  });
  return picture;
}
const LOAVES = Array.from({ length: BITES + 1 }, (_, bites) => loafAfter(bites));

/** The hand that holds the bread, in front of the character. */
function drawHand(picture: PixelGrid, { skin, shirt }: Look, y: number, aside: number) {
  picture.fill(45 + aside, y + 4, 9, TABLE.top + 6 - y, (x, row) => {
    const middle = 49 + aside + Math.round((row - y - 4) * 0.35);
    const side = Math.abs(x - middle);
    if (side > 3 || row > TABLE.top + 4) return null;
    if (side === 3 || row === y + 4) return INK;
    if (row < y + 8) return x > middle ? skin : mix(rgb(skin), rgb(shaded(skin)), 0.35);
    return x > middle ? shirt.color : shaded(shirt.color);
  });
}

interface Meal { bites: number; since: number; hasCheese?: boolean; aside?: number }

function drawMeal(picture: PixelGrid, look: Look, {
  bites, since, hasCheese = true, aside = 0,
}: Meal) {
  if (hasCheese) picture.stamp(CHEESE, 50 + aside, TABLE.top - 2);
  picture.stamp(MUG, 58 + aside, TABLE.top - 3);
  const isLifted = since < 9;
  const eaten = LOAVES[since < BITTEN ? bites - 1 : bites] ?? LOAVES[0];
  if (!isLifted) {
    picture.stamp(eaten, 30 + aside, TABLE.top - 1);
    return;
  }
  const height = [47, 43, 41, 40, 40, 40, 40, 43, 46][since];
  picture.stamp(eaten, 40 + aside, height - 1);
  drawHand(picture, look, height - 1, aside);
}

/** Crumbs, for as long as the mouth is full. */
function drawCrumbs(picture: PixelGrid, since: number, aside = 0) {
  if (since < BITTEN || since > BITTEN + 12) return;
  for (const [x, start] of [[41, 0], [46, 2], [43, 5], [48, 6]] as const) {
    const age = since - BITTEN - start;
    if (age >= 0 && age < 6) picture.set(x + aside + (age % 2), 40 + age * 2, age < 3 ? '#ffe2a6' : '#d99a54');
  }
}

function drawSteam(picture: PixelGrid, tick: number, aside = 0) {
  for (const [left, start] of [[60, 0], [63, 7]] as const) {
    const x = left + aside;
    const age = (tick + start) % 14;
    const below = picture.at(x + (Math.floor(age / 3) % 2), TABLE.top - 5 - age);
    if (below && age < 10) picture.set(x + (Math.floor(age / 3) % 2), TABLE.top - 5 - age, mix(below, rgb('#ffffff'), 0.75 - age * 0.06));
  }
}

/** Two or three leaves let go of the oak. */
function drawLeaves(picture: PixelGrid, tick: number) {
  for (const [x, start, leaf] of [[104, 0, '#c9d65a'], [92, 31, '#e0a63f'], [122, 52, '#9ccc52']] as const) {
    const age = (tick + start) % 74;
    const left = Math.round(x + picture.width - HALT.width - age * 0.28 + Math.sin(age * 0.35) * 3);
    if (age < 40) picture.rect(left, 16 + age, age % 4 < 2 ? 2 : 1, 1, leaf);
  }
}

/** Which wings it shows, one picture out of three. */
const FLIGHT = [0, 1, 2, 1];
const FLIES_IN = 6;

const dragonAt = (tick: number) => Math.round((tick - FLIES_IN) * 1.7) - 41;

/** Its shadow crosses the glade long before anybody dares to look up. */
function drawDragonShadow(picture: PixelGrid, tick: number) {
  const x = dragonAt(tick) + 20;
  picture.fill(x - 15, 43, 31, 7, (column, y) => {
    const below = picture.at(column, y);
    return below && Math.hypot((column - x) / 15, (y - 46) / 3) < 1 ? mix(below, rgb('#173a3a'), 0.42) : null;
  });
}

const CROW_COLORS = {
  o: '#1b1a2b', b: '#33334d', l: '#5b5f86', e: '#ffd75e', k: '#e0a63f',
};
const CROW_FLYING = [
  ['....bb......', '....bbb.....', '.ooobbbo....', 'keoobbbooooo', '.oooooooo...', '...ooo......'],
  ['............', '............', '.ooo........', 'keoooooooooo', '.oobbbooo...', '...bbbo.....', '...bb.......'],
].map((rows) => drawRows(rows, CROW_COLORS));
export const CROW_PERCHED = drawRows(['.ooo....', 'keobo...', '.ooobo..', '.olbbbo.', '.oobbboo', '..oooooo', '...k.koo'], CROW_COLORS);
const SCRAP = drawRows(['yy', 'yd'], FOOD);

/** Where the crow goes, and when it gets there: from the right, to the cheese, then to the oak. */
const crowWay = (aside: number) => [[0, 136 + aside, 14], [14, 59, 40], [24, 59, 40], [40, 97 + aside, 16]] as const;
const STEALS = 20;

/** It lands by the cheese, takes it, and goes to eat it on the branch. */
function drawCrow(picture: PixelGrid, tick: number) {
  const now = Math.max(0, tick - 10);
  if (tick < 10) return;
  const way = crowWay(picture.width - HALT.width);
  const last = way[way.length - 1];
  const hasCheese = now >= STEALS;
  if (now >= last[0] || (now >= way[1][0] && now < way[2][0])) {
    const isHome = now >= last[0];
    const [x, y] = isHome ? [last[1], last[2]] : [way[1][1], way[1][2]];
    const isPecking = !isHome && now > 16 && now < STEALS;
    picture.stamp(CROW_PERCHED, x, y + (isPecking ? 1 : 0));
    if (hasCheese) picture.stamp(SCRAP, x - 1, y + 2);
    return;
  }
  const leg = way.findIndex(([at], index) => now >= at && now < way[index + 1][0]);
  const [from, to] = [way[leg], way[leg + 1]];
  const share = (now - from[0]) / (to[0] - from[0]);
  const flying = CROW_FLYING[Math.floor(tick / 2) % 2];
  const [x, y] = [from[1] + (to[1] - from[1]) * share, from[2] + (to[2] - from[2]) * share - Math.sin(share * Math.PI) * 4].map(Math.round);
  // It turns around to go back to the oak.
  const isBack = to[1] > from[1];
  picture.stamp(isBack ? flying.mirrored() : flying, x, y);
  if (hasCheese) picture.stamp(SCRAP, isBack ? x + 11 : x - 1, y + 4);
}

const CUBE = {
  size: 25, feet: 57, pace: 0.85, from: 134, every: 210,
};
const REMAINS = {
  o: '#2a3a44', g: '#c9d2dc', G: '#8794a6', w: '#fbf6e6', W: '#cfc6ae', y: '#ffd35a', b: '#8a5638',
};
/** All that is left of those who came before. */
const SWALLOWED = [
  [drawRows(['.oooo..', 'oggggo.', 'ogGGggo', 'oGooGgo', 'ogggggo', '.oo.oo.'], REMAINS), 4, 5, 0],
  [drawRows(['ww....ww', 'wwwwwwwW', 'wWwwwwWW', 'WW....WW'], REMAINS), 12, 15, 2],
  [drawRows(['g.......', '.gG.....', '..gG.y..', '...gGy..', '...yyo..', '......bb', '.......b'], REMAINS), 14, 4, 4],
  [drawRows(['yy', 'yy'], REMAINS), 5, 17, 1],
] as const;

/** Where the cube is at a moment. It starts over, a good while later. */
const cubeAt = (tick: number, width: number) => Math.round(CUBE.from + width - HALT.width - (tick % Math.round((CUBE.every * width) / HALT.width)) * CUBE.pace);

/** It goes by without a hurry. One can see everything through it, the oak and its last meal. */
export function drawCube(picture: PixelGrid, tick: number, left = cubeAt(tick, picture.width), feet = CUBE.feet) {
  // It gathers itself, then lets itself go.
  const beat = Math.sin(tick * 0.42);
  const [wide, high] = [CUBE.size + Math.round(beat * 1.6), CUBE.size - Math.round(beat * 1.4)];
  const top = feet - high;
  // What it leaves on the grass shines for a while.
  picture.fill(left + wide, feet - 1, 34, 2, (x, y) => {
    const below = picture.at(x, y);
    return below && isWoven(x, y, 0.8 - (x - left - wide) / 40) ? mix(below, rgb('#d8ffe6'), 0.42) : null;
  });
  picture.fill(left + 2, feet, wide, 2, (x, y) => {
    const below = picture.at(x, y);
    return below && mix(below, rgb('#163c3a'), 0.4);
  });
  const jelly = (x: number, y: number) => {
    const [column, row] = [x - left, y - top];
    const ripple = row < 2 ? Math.sin(column * 0.6 + tick * 0.5) * 0.9 : 0;
    if (row + ripple < 0.4) return null;
    const isCorner = (column === 0 || column === wide - 1) && (row < 2 || row === high - 1);
    if (isCorner) return null;
    const below = picture.at(x, y);
    if (!below) return null;
    if (column === 0 || column === wide - 1 || row === high - 1) return mix(below, rgb('#1f6a5c'), 0.72);
    if (row + ripple < 1.5) return mix(below, rgb('#e6fff2'), 0.8);
    // The far edges can be seen through it.
    if (column === 6 || row === 6) return mix(below, rgb('#b8f5dc'), 0.42);
    if (column === 2 && row > 3 && row < high - 6) return mix(below, rgb('#ffffff'), 0.72);
    return mix(below, rgb(row > high * 0.6 ? '#3fae92' : '#7fe0bf'), 0.52);
  };
  picture.fill(left, top - 1, wide, high + 1, jelly);
  for (const [thing, x, y, late] of SWALLOWED) {
    const floating = Math.round(Math.sin(tick * 0.16 + late * 1.7) * 1.4);
    picture.fill(left + x, top + y + floating, thing.width, thing.height, (column, row) => {
      const pixel = thing.at(column - left - x, row - top - y - floating);
      return pixel && mix(pixel, rgb('#7fe0bf'), 0.14);
    });
  }
}

const WING_COLORS = { o: INK, a: '#ff8f3a', y: '#ffd95e' };
export const BUTTERFLY = [
  ['aa.aa', 'ayoya', '.aoa.', '.y.y.'],
  ['.a.a.', '.yoy.', '..o..', '.....'],
].map((rows) => drawRows(rows, WING_COLORS));
const LANDS = 44;

/** It wanders about, then chooses the nose of the character. */
function drawButterfly(picture: PixelGrid, tick: number, sunk: number) {
  const isDown = tick >= LANDS;
  const away = Math.max(0, LANDS - tick);
  const x = 41 + away * 1.5 + (isDown ? 0 : Math.sin(tick * 0.33) * 5);
  const y = 33 + sunk - (isDown ? 0 : away * 0.32 + Math.sin(tick * 0.5) * 4);
  // At rest, the wings open and close slowly.
  const wings = BUTTERFLY[Math.floor(tick / (isDown ? 6 : 1)) % 2];
  picture.stamp(wings, Math.round(x), Math.round(y));
}

interface HaltMoment {
  tick: number;
  /** Hit dice spent since the character sat down: a bite each. */
  bites: number;
  /** For how long the last bite has lasted. */
  since?: number;
  cat?: CatLook | null;
  sight?: DaySight | null;
}

/** Somebody behind a stump, who looks up from time to time, and is happy with a full mouth. */
function setUpGuest(look: Look, aside = 0) {
  // Out of the way: nobody eats with a sword in hand.
  const [awake, blinking, happy] = (['open', 'shut', 'happy'] as const).map((eyes) => drawCharacter(look, { pose: { ...AT_REST, eyes }, isArmed: false, light: DAYLIGHT }));
  /** Returns how low they sit, as they breathe or chew. */
  return (picture: PixelGrid, tick: number, since: number) => {
    const isChewing = since >= BITTEN && since < CHEWED;
    let character = tick % 37 ? awake : blinking;
    if (since < CHEWED) character = since < BITTEN - 1 ? awake : happy;
    const sunk = isChewing ? Math.floor(since / 2) % 2 : Math.floor(tick / 10) % 2;
    picture.fill(GUEST.left + aside, GUEST.top, character.width, GUEST.hidden, (x, y) => character.at(x - GUEST.left - aside, y - GUEST.top - sunk));
    return sunk;
  };
}

/** A friend has a bite every so often, whatever the character does. */
const HUNGRY_EVERY = 84;
const biteOf = (tick: number) => {
  const now = tick + HUNGRY_EVERY - 30;
  return { bites: (Math.floor(now / HUNGRY_EVERY) % BITES) + 1, since: now % HUNGRY_EVERY };
};

/** The character has a bite to eat in the middle of the day, maybe with a `friend`. Each picture then comes at the pace of its tick. */
export function setUpHalt(look: Look, friend: Look | null = null) {
  const { width } = friend ? SHARED_REST : HALT;
  const [above, below] = [sky(width), land(width)];
  const own = setUpGuest(look);
  const other = friend && setUpGuest(friend, NEXT_SEAT);
  const table = new PixelGrid(width, HALT.height);
  drawTable(table);
  if (friend) drawTable(table, NEXT_SEAT);
  return ({
    tick, bites, since = Infinity, cat = null, sight = null,
  }: HaltMoment) => {
    const picture = above.map((pixel) => pixel);
    drawClouds(picture, tick);
    if (sight === 'dragon') picture.stamp(DRAGON[FLIGHT[Math.floor(tick / 3) % FLIGHT.length]], dragonAt(tick), -1);
    picture.stamp(below);
    if (sight === 'dragon') drawDragonShadow(picture, tick);
    if (sight === 'cube') drawCube(picture, tick);
    const sunk = own(picture, tick, since);
    const theirs = biteOf(tick);
    other?.(picture, tick + 11, theirs.since);
    if (sight === 'butterfly' && since >= CHEWED) drawButterfly(picture, tick, sunk);
    picture.stamp(table);
    // The loaf is over: the next bite starts another one.
    drawMeal(picture, look, { bites: bites ? ((bites - 1) % BITES) + 1 : 0, since, hasCheese: sight !== 'crow' || tick < 10 + STEALS });
    drawSteam(picture, tick);
    drawCrumbs(picture, since);
    if (friend) {
      drawMeal(picture, friend, { ...theirs, aside: NEXT_SEAT });
      drawSteam(picture, tick + 5, NEXT_SEAT);
      drawCrumbs(picture, theirs.since, NEXT_SEAT);
    }
    if (cat) {
      const guest = sittingCat(cat, tick, 75 + (friend ? ASIDE : 0), 61);
      picture.stamp(guest.picture, guest.x, guest.y);
    }
    if (sight === 'crow') drawCrow(picture, tick);
    drawLeaves(picture, tick);
    return picture;
  };
}
