import { rgb } from './color';
import { INK } from './layers';
import { PixelGrid } from './PixelGrid';
import { drawRows } from './rows';

export const COATS = ['grey', 'black', 'ginger', 'tabby', 'white', 'tortoiseshell'] as const;
export const COLLARS = ['none', 'red', 'gold', 'green', 'blue', 'violet'] as const;

/** The cat, as the player wants it. */
export interface CatLook {
  coat: (typeof COATS)[number];
  collar: (typeof COLLARS)[number];
}

/** How it came out of the woods. */
export const STRAY: CatLook = { coat: 'grey', collar: 'none' };

/** The fur, its stripes, its lit side, then the belly and the eyes. */
const FURS: Record<CatLook['coat'], Record<'g' | 'd' | 'l' | 'w' | 'e', string>> = {
  grey: {
    g: '#8f96ae', d: '#626984', l: '#b7bed2', w: '#f6f1e9', e: '#ffd75e',
  },
  black: {
    g: '#4c485c', d: '#3d3a4c', l: '#6f6a84', w: '#5d5970', e: '#c6f06a',
  },
  ginger: {
    g: '#ea9a4c', d: '#c4682a', l: '#f9c98d', w: '#fff3e0', e: '#8fd06a',
  },
  tabby: {
    g: '#b0906c', d: '#5e4838', l: '#d3ba98', w: '#f1e5cf', e: '#ffd75e',
  },
  white: {
    g: '#f2ede8', d: '#ddd3cd', l: '#ffffff', w: '#ffffff', e: '#76c0ff',
  },
  tortoiseshell: {
    g: '#4a4350', d: '#4a4350', l: '#f3b06c', w: '#f6eadb', e: '#ffd75e',
  },
};
const PATCH = '#e08d45';

export const COLLAR_COLORS: Record<Exclude<CatLook['collar'], 'none'>, string> = {
  red: '#d8354a', gold: '#eebd3f', green: '#36a05f', blue: '#3b7fe0', violet: '#9250d8',
};
const BELL = '#ffe07a';

/** Lays the parts of the cat on each other, from the bottom. */
function join(width: number, height: number, ...parts: readonly (readonly [part: PixelGrid, left: number, top: number])[]) {
  const picture = new PixelGrid(width, height);
  parts.forEach(([part, left, top]) => picture.stamp(part, left, top));
  return picture;
}

/** As big for its body as that of the character. */
const head = (...eyes: [string, string]) => [
  '.o.....o.',
  'olo...olo',
  'opgooogpo',
  'oggdgdggo',
  'oggdgdggo',
  ...eyes,
  'owwwpwwwo',
  '.owwowwo.',
  '..ooooo..',
];
const AWAKE = head('ogegggego', 'ogogggogo');
const ASLEEP = head('ogggggggo', 'ooogggooo');
const PLEASED = head('ogogggogo', 'oogogogoo');

/** Seen from the side, the tail up. */
const BODY = [
  '..............oo..',
  '..............olo.',
  '...............ogo',
  '...............ogo',
  '......ooooooooogo.',
  '.....ogdggdggdggo.',
  '.....ogdggdggdggo.',
  '.....ogggdggdgggo.',
  '.....oggggggggggo.',
  '.....owwwwwwwwwgo.',
];
const STEPS = [
  ['....oggo.oggoogggo', '....owwo.owo.oowwo', '....ooo..oo....ooo'],
  ['.....oggooggooggo.', '.....owwo..owwowo.', '......ooo...ooooo.'],
];

/** The end of the tail beats the time. */
const SEATED = [
  '...oggwwwggo.',
  '..oggwwwwwggo',
  '..odgwwwwwgdo',
  '..ogggwwwgggo',
  '..odggwwwggdo',
];
const TAILS = [
  ['ooogggwowgggo', 'olgowwwowwwo.', '.oooooooooo..'],
  ['oo.oggwowgggo', 'ologwwwowwwo.', '.oooooooooo..'],
];

/** The back in a ball. The head and the tail are laid on it. */
const BACK = [
  '.....ooooooo......',
  '...ooldggdggoo....',
  '..olgdggdggdggo...',
  '.olggdggdggdgggo..',
  '.oggdggdggdggggo..',
  'oggggggggggggggo..',
  'ogdgggggggggggggo.',
  'oggdgggggggggggo..',
  '.ogggggggggggoo...',
  '..ooooooooooo.....',
];
const TAIL = [
  '.ooooooo....',
  'ogdggdggoo..',
  'oggdggdglwwo',
  '.oooooooooo.',
];

/** Every pose of a cat, drawn once in its colours. */
function drawPoses({ coat, collar }: CatLook) {
  const fur = FURS[coat];
  const draw = (rows: readonly string[]) => {
    const picture = drawRows(rows, { o: INK, p: '#ee9aa0', ...fur });
    if (coat !== 'tortoiseshell') return picture;
    // Patches of another colour, where the fur is neither belly nor face.
    const [plain, patch] = [String(rgb(fur.g)), rgb(PATCH)];
    return picture.map((pixel, x, y) => (String(pixel) === plain && Math.sin(x * 0.9 + y * 0.5) + Math.sin(y * 1.1 - x * 0.5) > 0.1 ? patch : pixel));
  };
  const withCollar = (picture: PixelGrid, band: readonly (readonly [x: number, y: number])[], bell?: readonly [x: number, y: number]) => {
    if (collar === 'none') return picture;
    picture.dots(COLLAR_COLORS[collar], ...band);
    if (bell) picture.dots(collar === 'gold' ? '#fff6d8' : BELL, bell);
    return picture;
  };
  const sitting = (face: readonly string[]) => TAILS.map((tail) => withCollar(
    join(13, 17, [draw([...SEATED, ...tail]), 0, 9], [draw(face), 3, 0]),
    [[4, 10], [5, 10], [6, 10], [7, 10], [8, 10], [9, 10], [10, 10]],
    [7, 11],
  ));
  return {
    walking: STEPS.map((legs, step) => withCollar(join(18, 13, [draw([...BODY, ...legs]), 0, 0], [draw(AWAKE), 0, 1 + step]), [[9, 5], [9, 6], [9, 7], [9, 8]], [9, 9])),
    sat: sitting(AWAKE),
    purring: sitting(PLEASED),
    blinking: sitting(ASLEEP),
    // Asleep, its back rises and falls.
    curled: [0, 1].map((sunk) => withCollar(join(21, 12, [draw(BACK), 0, 1 + sunk], [draw(ASLEEP), 11, 1], [draw(TAIL), 2, 8]), [[10, 5], [10, 6], [10, 7]])),
  };
}

const drawnCats = new Map<string, ReturnType<typeof drawPoses>>();

function posesOf(cat: CatLook) {
  const key = `${cat.coat} ${cat.collar}`;
  const poses = drawnCats.get(key) ?? drawPoses(cat);
  drawnCats.set(key, poses);
  return poses;
}

/** Where it comes from, then the place it has chosen. */
const WOODS = { x: 134, feet: 50 };
const PLACE = { x: 67, feet: 62 };
const ARRIVES = 5;
const SITS = 27;
/** From here on, only its breath moves. */
export const CURLS_UP = 46;

/** The feet are at the bottom of each picture. */
const stand = (picture: PixelGrid, left: number, feet: number) => ({ picture, x: Math.round(left), y: Math.round(feet) - picture.height + 1 });

export const catWalking = (cat: CatLook, tick: number) => posesOf(cat).walking[tick % 2];
export const curledCat = (cat: CatLook, tick: number) => posesOf(cat).curled[Math.floor(tick / 8) % 2];
export const satCat = (cat: CatLook, tick: number) => posesOf(cat).sat[Math.floor(tick / 5) % 2];
/** Its whole body hums. */
export const purringCat = (cat: CatLook, tick: number) => posesOf(cat).purring[tick % 2];
const blinkingCat = (cat: CatLook, tick: number) => posesOf(cat).blinking[Math.floor(tick / 5) % 2];

export const sleepingCat = (cat: CatLook, tick: number, left: number, feet: number) => stand(curledCat(cat, tick), left, feet);
export const sittingCat = (cat: CatLook, tick: number, left: number, feet: number, isBlinking = false) => stand((isBlinking ? blinkingCat : satCat)(cat, tick), left, feet);

/** From its place by the fire to somewhere better, in one leap: `way` goes from 0 to 1. */
export const catLeaping = (cat: CatLook, tick: number, to: { x: number; feet: number }, way: number) => stand(
  catWalking(cat, tick).mirrored(),
  PLACE.x + (to.x - PLACE.x) * way,
  PLACE.feet + (to.feet - PLACE.feet) * way - Math.sin(way * Math.PI) * 9,
);

/** The cat of the camp. It comes out of the woods, warms itself, then sleeps. */
export function catAt(cat: CatLook, tick: number) {
  if (tick < ARRIVES) return null;
  if (tick >= CURLS_UP) return sleepingCat(cat, tick, PLACE.x - 4, PLACE.feet);
  if (tick >= SITS) return sittingCat(cat, tick, PLACE.x, PLACE.feet);
  const way = (tick - ARRIVES) / (SITS - ARRIVES);
  // It walks around the fire before it comes closer.
  const near = Math.max(0, way - 0.55) / 0.45;
  return stand(catWalking(cat, tick), WOODS.x + (PLACE.x - WOODS.x) * way, WOODS.feet + (PLACE.feet - WOODS.feet) * near);
}
