import { isWoven } from '@/shared/utils/weave';
import {
  catAt, catLeaping, CURLS_UP, sittingCat, sleepingCat, STRAY, type CatLook,
} from './cat';
import { inLab, mix, rgb } from './color';
import { drawFrame, drawGem } from './frame';
import { INK } from './layers';
import { PixelGrid } from './PixelGrid';
import { AT_REST, drawCharacter, type Look } from './portrait';
import { pine } from './scenes';
import {
  drawBats, drawBloodMoon, drawFullMoon, drawNorthernLights, drawRedEyes, drawShootingStars, drawWolf, FULL_MOON,
} from './nightSky';
import type { NightSight } from './sights';

const CAMP = { width: 132, height: 64 };
/** With somebody on the other side of the fire. */
export const SHARED_REST = { width: 198, height: 64 };
const GROUND = 43;
const FIRE = { x: 95, y: 57 };
/** Where the drawing of the character is laid, and the first row that the blanket hides. */
const SLEEPER = { left: 19, top: 17, hidden: 37 };
const FIRELIGHT = '#ffa24a';
const RINGS = 6;

/** How high the flames rise on each side of the fire, for each picture of its dance. */
const FLAMES = [
  [3, 6, 10, 15, 18, 13, 11, 7, 3],
  [4, 8, 12, 14, 16, 17, 10, 6, 2],
  [2, 6, 9, 16, 19, 14, 12, 8, 4],
  [3, 7, 13, 17, 15, 12, 9, 7, 3],
] as const;
const FLAME_WIDTH = 2;
const HEARTS = [[0.24, '#fff6c2'], [0.5, '#ffd45e'], [0.78, '#f9902e'], [1, '#dd4a1f']] as const;

/** How the moon is tonight, for the nights when it changes everything. */
type Moon = 'young' | 'full' | 'blood' | 'none';

/** As much room on the other side. What is there is a reflection of this side. */
function widened(picture: PixelGrid, width: number) {
  if (width === picture.width) return picture;
  const wide = new PixelGrid(width, picture.height);
  wide.fill(0, 0, width, picture.height, (x, y) => picture.at(x < CAMP.width ? x : CAMP.width * 2 - 1 - x, y));
  return wide;
}

function sky(moon: Moon, width = CAMP.width) {
  const stars = new PixelGrid(CAMP.width, CAMP.height);
  if (moon === 'blood') {
    stars.fade(0, GROUND, ['#16040f', '#330818', '#5a1220', '#8a2c28']);
    stars.dots('#d88a80', [9, 7], [31, 4], [47, 12], [70, 15], [127, 5], [40, 20], [5, 19]);
  } else {
    stars.fade(0, GROUND, ['#0a0f2c', '#121944', '#22285e', '#3a3a70']);
    stars.dots('#cfd8ff', [9, 7], [31, 4], [47, 12], [60, 5], [70, 15], [84, 8], [101, 4], [118, 11], [127, 5], [77, 3], [40, 20], [5, 19]);
    stars.dots('#7f8ac8', [18, 13], [54, 3], [66, 9], [91, 14], [109, 8], [123, 18], [25, 9], [97, 20]);
  }
  const picture = widened(stars, width);
  if (moon === 'blood') {
    drawBloodMoon(picture);
    return picture;
  }
  if (moon === 'full') {
    drawFullMoon(picture);
    return picture;
  }
  if (moon === 'none') return picture;
  // The moon, a few days old.
  picture.glow(108, 14, 13, '#a9b8f0', 0.5);
  picture.fill(102, 8, 13, 13, (x, y) => (Math.hypot(x - 108, y - 14) < 5.4 && Math.hypot(x - 105.4, y - 12.6) > 4.4 ? '#f4efcf' : null));
  return picture;
}

/** The full moon lights whatever is turned to the sky, the more so the closer it is. */
function silver(picture: PixelGrid) {
  const { width } = picture;
  const isLit = picture.pixels.map((pixel, index) => pixel !== null && (index < width || !picture.pixels[index - width]));
  picture.fill(0, 0, width, GROUND + 9, (x, y) => {
    const below = picture.at(x, y);
    if (!below) return null;
    const near = Math.max(0, 1 - Math.abs(x - FULL_MOON.x) / 90);
    if (isLit[y * width + x]) return mix(below, rgb('#dbe6ff'), 0.2 + near * 0.35);
    return y >= GROUND && isWoven(x, y, near * (1 - (y - GROUND) / 9)) ? mix(below, rgb('#a9c0f0'), 0.2) : null;
  });
}

/** Everything takes its colour, but for what the fire holds. */
const redden = (picture: PixelGrid) => picture.fill(0, 0, picture.width, CAMP.height, (x, y) => {
  const below = picture.at(x, y);
  return below && mix(mix(below, rgb('#1a0510'), 0.34), rgb('#a01c26'), 0.24);
});

/** A log to lean on. */
function drawLog(picture: PixelGrid, left: number) {
  picture.rect(left, 50, 60, 7, '#2b1a22');
  picture.rect(left + 1, 51, 58, 5, '#6d4534');
  picture.rect(left + 1, 51, 58, 1, '#8f6044');
  picture.rect(left + 7, 54, 21, 1, '#523126');
  picture.rect(left + 37, 53, 14, 1, '#523126');
  picture.rect(left + 56, 51, 3, 5, '#c08d5e');
  picture.set(left + 57, 53, '#8f6044');
}

/** What stands in front of the sky. */
function clearing(moon: Moon, width = CAMP.width) {
  const woods = new PixelGrid(CAMP.width, CAMP.height);
  for (const [x, height] of [[4, 23], [16, 18], [29, 25], [43, 20], [57, 24], [70, 19], [82, 22], [96, 17], [109, 23], [122, 20]]) pine(woods, x, GROUND + 1, height, '#1a2c4c', '#22395c');
  // The two that stand on the edge would be in the middle of a wider picture.
  for (const [x, height] of [[-2, 34], [10, 29], ...(width === CAMP.width ? [[121, 32], [133, 36]] : [])]) pine(woods, x, GROUND + 3, height, '#0f1c33', '#172a44');
  woods.fade(GROUND, CAMP.height, ['#27424a', '#1d2f3a', '#141f2b']);
  const picture = widened(woods, width);
  if (width > CAMP.width) for (const [x, height] of [[width - 11, 30], [width + 1, 35]]) pine(picture, x, GROUND + 3, height, '#0f1c33', '#172a44');
  if (moon === 'full') silver(picture);
  for (let x = 2; x < width; x += 5) {
    picture.set(x, GROUND + (x % 3), '#3b6158');
    picture.set(x + 2, GROUND + 6 + (x % 7), '#2f4f50');
  }
  drawLog(picture, 13);
  if (width > CAMP.width) drawLog(picture, width - 73);
  if (moon === 'blood') redden(picture);
  return picture;
}

interface Wool { lit: string; plain: string; dark: string; fold: string; stripe: string; litStripe: string }
const RED_WOOL: Wool = {
  lit: '#e8744a', plain: '#a9414a', dark: '#8a3442', fold: '#7a2c3a', stripe: '#d59b48', litStripe: '#ffd98a',
};
const BLUE_WOOL: Wool = {
  lit: '#7fa6c9', plain: '#3f6494', dark: '#314f7c', fold: '#2a406a', stripe: '#c9b27a', litStripe: '#ffe2a0',
};

/** Wrapped up to the chin. It rises and falls with the breath. */
function drawBlanket(picture: PixelGrid, breath: number, wool = RED_WOOL) {
  const top = 48 + breath;
  const bottom = 61;
  const center = SLEEPER.left + 24;
  const reach = (y: number) => Math.round(11 + 11 * Math.sin((Math.min(1, (y - top + 2) / (bottom - top)) * Math.PI) / 2));
  picture.fill(center - 24, top, 48, bottom - top + 1, (x, y) => {
    const side = reach(y) - Math.abs(x - center + 0.5);
    if (side < 0) return null;
    if (side < 1 || y === top || y === bottom) return INK;
    const isLit = x > center + reach(y) - 5;
    if ((y - top) % 5 === 3) return isLit ? wool.litStripe : wool.stripe;
    // Folds hang from the shoulders.
    if ((x - center + 60) % 9 === 0 && y > top + 3) return wool.fold;
    if (isLit) return wool.lit;
    return x < center - 8 ? wool.dark : wool.plain;
  });
}

/** `strength`, from 0 to 1, is how high they burn. */
export function drawFlames(picture: PixelGrid, tick: number, { x: center, y: base }: { x: number; y: number }, strength = 1) {
  const heights = FLAMES[tick % FLAMES.length];
  const left = center - Math.floor((heights.length * FLAME_WIDTH) / 2);
  picture.fill(left, base - 20, heights.length * FLAME_WIDTH, 20, (x, y) => {
    const height = Math.max(1, heights[Math.floor((x - left) / FLAME_WIDTH)] * strength - ((x + tick) % 2));
    const rise = (base - y) / height;
    // The middle of the fire is the hottest.
    const heat = Math.hypot(rise, Math.abs(x - center) / 11);
    return rise > 1 ? null : HEARTS.find(([limit]) => heat <= limit)?.[1] ?? '#c23a22';
  });
}

function drawFire(picture: PixelGrid, tick: number, strength = 1) {
  const { x: center, y: base } = FIRE;
  drawFlames(picture, tick, FIRE, strength);
  picture.rect(center - 10, base - 1, 20, 3, INK);
  picture.rect(center - 9, base - 1, 18, 2, '#7a4a33');
  picture.rect(center - 7, base - 2, 6, 1, '#ffb052');
  picture.rect(center + 2, base - 2, 5, 1, '#e8662a');
  picture.dots('#b98058', [center - 8, base - 1], [center + 7, base]);
  for (const x of [-13, -9, -4, 1, 6, 10]) {
    picture.rect(center + x, base + 2, 4, 2, '#5a5f73');
    picture.rect(center + x, base + 2, 3, 1, '#9298aa');
  }
  // Sparks go up and die out.
  for (const [x, start] of [[-3, 0], [4, 5], [1, 9]]) {
    const age = (tick + start) % 13;
    if (age < 9) picture.set(center + x + (age % 3) - 1, base - 18 - age * 2, age < 5 ? '#ffd45e' : '#d8652c');
  }
}

/** Poked, the fire spits sparks for as many pictures. */
const SPARKS_FOR = 11;
/** Somebody who cares that much for the fire deserves a marshmallow. More care, and it browns, then burns. */
export const POKES = { offered: 10, golden: 18, burnt: 26 } as const;
const TREAT = { x: 107, y: 45 };

function drawSparks(picture: PixelGrid, pokes: number, since: number) {
  if (since >= SPARKS_FOR) return;
  for (let spark = 0; spark < 14; spark += 1) {
    const age = since - (spark % 4);
    // They leave in every direction, never twice the same.
    const lean = Math.sin(spark * 2.4 + pokes * 1.7);
    const speed = 1.6 + ((spark * 7 + pokes * 3) % 5) * 0.38;
    if (age >= 0) picture.set(Math.round(FIRE.x + lean * age * 1.7), Math.round(FIRE.y - 12 - age * speed + age * age * 0.09), age < 4 ? '#fff1a8' : '#ff9a3c');
  }
}

function drawTreat(picture: PixelGrid, tick: number, pokes: number) {
  if (pokes < POKES.offered) return;
  const { x, y } = TREAT;
  // The stick is planted in the ground.
  for (let step = 0; step < 15; step += 1) picture.set(x + 3 + step, y + 2 + Math.round(step * 0.95), step % 5 ? '#c8935e' : '#8f6044');
  const isBurnt = pokes >= POKES.burnt;
  let [plain, lit] = ['#f6ece2', '#ffffff'];
  if (pokes >= POKES.golden) [plain, lit] = ['#d8954c', '#f3c078'];
  if (isBurnt) [plain, lit] = ['#2c2024', '#4a363a'];
  picture.rect(x - 2, y - 2, 6, 5, INK);
  picture.rect(x - 1, y - 1, 4, 3, plain);
  picture.rect(x - 1, y - 1, 2, 1, lit);
  if (isBurnt) {
    const flame = tick % 3;
    picture.rect(x, y - 4 - (flame ? 1 : 0), 2, 3, '#f9902e');
    picture.set(x + (tick % 2), y - 5 - flame, '#ffd45e');
  }
}

/** Small letters that drift away from the sleeper, toward the fire. */
function drawSnore(picture: PixelGrid, tick: number, isAcross = false) {
  for (const [start, size] of [[0, 3], [8, 4], [16, 5]] as const) {
    const age = (tick + 24 - start) % 24;
    const drift = 58 + Math.floor(age / 2) + (Math.floor(age / 3) % 2);
    const x = isAcross ? picture.width - drift - size : drift;
    const y = 27 - age;
    const color = age < 10 ? '#eef2ff' : '#8f9ace';
    // The three strokes of a z.
    if (age < 15) picture.fill(x, y, size, size, (column, row) => (row === y || row === y + size - 1 || column - x === size - 1 - (row - y) ? color : null));
  }
}

/** The light of the fire, in rings that melt into each other. The sky hardly catches it. */
function lightAround(picture: PixelGrid, reach: number) {
  const warm = rgb(FIRELIGHT);
  picture.fill(0, 0, picture.width, CAMP.height, (x, y) => {
    const below = picture.at(x, y);
    const distance = Math.hypot(x - FIRE.x, (y - FIRE.y + 3) * 1.25);
    const strength = Math.max(0, 1 - distance / reach) * (y < GROUND ? 0.62 : 1) * RINGS;
    const ring = Math.floor(strength) + (isWoven(x, y, strength % 1) ? 1 : 0);
    return below && ring ? mix(below, warm, ring * 0.085) : null;
  });
}

/** Where the cat sleeps. */
export type Bed = 'fire' | 'blanket' | 'head';
/** It takes this long to jump there. */
const LEAPS_FOR = 6;

interface CampMoment {
  tick: number;
  asleep: boolean;
  /** The eyelids are heavy: shut for an instant, before sleep. */
  drowsy?: boolean;
  /** Who shares the fire: near it, on the blanket, or on the head of the sleeper. */
  cat?: Bed;
  /** It is there already, and asleep. */
  isCatSettled?: boolean;
  catLook?: CatLook;
  /** How many times the fire was poked, and for how many pictures the last one has lasted. */
  pokes?: number;
  sincePoke?: number;
  /** How close it has come, from 0 to 1, when it only watches from the woods. */
  watcher?: number;
  sight?: NightSight | null;
}

/** It comes to the fire first, whatever it has in mind. Then it goes where it is warmer. */
function catGoingTo(bed: Bed, look: CatLook, tick: number, crown: number) {
  if (bed === 'fire' || tick < CURLS_UP - LEAPS_FOR) return catAt(look, tick);
  const [left, feet] = bed === 'blanket' ? [SLEEPER.left + 23, 61] : [SLEEPER.left + 13, crown + 4];
  return tick < CURLS_UP ? catLeaping(look, tick, { x: left, feet }, (tick - CURLS_UP + LEAPS_FOR) / LEAPS_FOR) : sleepingCat(look, tick, left, feet);
}

/** The cat takes the light of the fire, more and more as it comes closer. */
function drawCat(picture: PixelGrid, tick: number, bed: Bed, look: CatLook, crown: number, isSettled: boolean) {
  const cat = catGoingTo(bed, look, isSettled ? tick + CURLS_UP : tick, crown);
  if (!cat) return;
  const [warm, ink] = [rgb(FIRELIGHT), String(rgb(INK))];
  const lit = cat.picture.map((pixel, x, y) => {
    const strength = 0.34 - Math.hypot(cat.x + x - FIRE.x, cat.y + y - FIRE.y) * 0.008;
    return String(pixel) === ink ? pixel : mix(pixel, warm, Math.max(0, strength));
  });
  picture.stamp(lit, cat.x, cat.y);
}

/** From here on, the fire draws the whole of it. */
const SEEN_FROM = 0.7;

/** Two eyes between the trees. They shut from time to time, and are gone when somebody looks for too long. */
function drawWatcher(picture: PixelGrid, tick: number, nearness: number, look: CatLook) {
  const now = tick % 96;
  const isBlinking = [30, 31, 55, 58].includes(now);
  const isSeen = nearness > SEEN_FROM;
  // Only the eyes can be seen from afar: shut, nothing is left of it.
  if (!isSeen && (isBlinking || now < 12 || now > 84)) return;
  const [left, top] = isSeen ? [118, 38] : [Math.round(125 - nearness * 8), Math.round(31 + nearness * 9)];
  if (isSeen) {
    const cat = sittingCat(look, tick, left - 3, top + 16, isBlinking);
    picture.stamp(cat.picture.map((fur) => mix(fur, rgb('#141a30'), 0.94 - nearness * 0.34)), cat.x, cat.y);
  }
  if (!isBlinking) for (const x of [left + 2, left + 6]) picture.dots('#ffe98a', [x, top + 5], [x, top + 6]);
}

const places = new Map<string, { above: PixelGrid; below: PixelGrid }>();

function placeOf(moon: Moon, width: number) {
  const key = `${moon} ${width}`;
  const known = places.get(key);
  if (known) return known;
  const place = { above: sky(moon, width), below: clearing(moon, width) };
  places.set(key, place);
  return place;
}

const MOONS: Partial<Record<NightSight, Moon>> = { fullMoon: 'full', bloodMoon: 'blood' };
/** The first row where there is something of the head, hair and hat included. */
const crownOf = (character: PixelGrid) => {
  const row = Array.from({ length: character.height }, (_, y) => y).find((y) => Array.from({ length: 11 }, (_, x) => character.at(19 + x, y)).filter(Boolean).length > 5);
  return SLEEPER.top + (row ?? 0);
};

/** Facing the fire, its light on one side. Away from it, the night takes the colours. */
const nightfallOn = (look: Look) => (['open', 'shut'] as const).map((eyes) => drawCharacter(look, { pose: { ...AT_REST, eyes }, isArmed: false, light: FIRELIGHT })
  .map((pixel, x) => mix(inLab(pixel, ([lightness, a, b]) => [lightness * 0.94, a, b]), rgb('#1c2350'), Math.max(0, 0.34 - x * 0.011))));

/** Leaning on the log, under a blanket. */
function drawSleeper(picture: PixelGrid, character: PixelGrid, breath: number, wool?: Wool) {
  picture.fill(SLEEPER.left, SLEEPER.top, character.width, SLEEPER.hidden, (x, y) => character.at(x - SLEEPER.left, y - SLEEPER.top - breath));
  drawBlanket(picture, breath, wool);
}

/** The same, seen from the other side of the fire. They are only drawn again when something about them moves. */
function setUpAcross(look: Look) {
  const [awake, sleeping] = nightfallOn(look);
  const drawn = new Map<string, PixelGrid>();
  return (tick: number, asleep: boolean) => {
    const isShut = asleep || (tick > 14 && tick < 17);
    // Never the same breath as the other sleeper.
    const breath = asleep && Math.floor((tick + 5) / 10) % 2 ? 1 : 0;
    const key = `${isShut} ${breath}`;
    const known = drawn.get(key);
    if (known) return known;
    const side = new PixelGrid(CAMP.width, CAMP.height);
    drawSleeper(side, isShut ? sleeping : awake, breath, BLUE_WOOL);
    drawn.set(key, side.mirrored());
    return drawn.get(key) ?? side;
  };
}

/** The character by the fire, at the end of the day. A `friend` may share it. Each picture then comes at the pace of its tick. */
export function setUpCamp(look: Look, friend: Look | null = null) {
  const [awake, sleeping] = nightfallOn(look);
  const crown = crownOf(sleeping);
  const { width } = friend ? SHARED_REST : CAMP;
  const across = friend && setUpAcross(friend);
  return ({
    tick, asleep, drowsy = false, cat, isCatSettled = false, catLook = STRAY, watcher, sight = null, pokes = 0, sincePoke = Infinity,
  }: CampMoment) => {
    const { above, below } = placeOf((sight && MOONS[sight]) ?? 'young', width);
    // The fire burns low on such a night.
    const isBlood = sight === 'bloodMoon';
    const picture = above.map((pixel) => pixel);
    if (sight === 'northernLights') drawNorthernLights(picture, tick);
    if (sight === 'shootingStars') drawShootingStars(picture, tick);
    if (sight === 'fullMoon') drawBats(picture, tick);
    if (isBlood) drawWolf(picture, tick);
    picture.stamp(below);
    if (isBlood) drawRedEyes(picture, tick);
    lightAround(picture, (isBlood ? 46 : 62) + [0, 3, 1, 4][tick % 4] + (sincePoke < SPARKS_FOR ? 9 : 0));
    const breath = asleep && Math.floor(tick / 9) % 2 ? 1 : 0;
    if (!cat && watcher !== undefined) drawWatcher(picture, tick, watcher, catLook);
    drawSleeper(picture, asleep || drowsy ? sleeping : awake, breath);
    if (across) picture.stamp(across(tick, asleep), width - CAMP.width);
    if (cat) drawCat(picture, tick, cat, catLook, crown + breath, isCatSettled);
    drawFire(picture, tick, isBlood ? 0.62 : 1);
    drawSparks(picture, pokes, sincePoke);
    drawTreat(picture, tick, pokes);
    if (asleep) drawSnore(picture, tick);
    if (across && asleep) drawSnore(picture, tick + 13, true);
    return picture;
  };
}

/** The fire is in the middle of it. */
const GATHERING = { width: FIRE.x * 2, height: CAMP.height };

/** Awake for once, and in good company. What is `behind` everybody is drawn before the fire lights it, the rest after. */
export function setUpGathering(look: Look) {
  const [awake, blinking, happy] = (['open', 'shut', 'happy'] as const).map((eyes) => drawCharacter(look, { pose: { ...AT_REST, eyes }, isArmed: false, light: FIRELIGHT }));
  const [above, below] = [widened(sky('none'), GATHERING.width), widened(clearing('young'), GATHERING.width)];
  // The bark goes on where the log ends.
  below.rect(CAMP.width, 49, GATHERING.width - CAMP.width, 9, '#1d2f3a');
  below.fill(CAMP.width, 49, GATHERING.width - CAMP.width, 9, (x, y) => (isWoven(x, y, (y - 49) / 9) ? '#18262f' : null));
  return (tick: number, isMerry: boolean, { inSky, behind, around }: Record<'inSky' | 'behind' | 'around', (picture: PixelGrid) => void>) => {
    const picture = above.map((pixel) => pixel);
    inSky(picture);
    picture.stamp(below);
    behind(picture);
    lightAround(picture, 74 + [0, 3, 1, 4][tick % 4]);
    const breath = Math.floor(tick / 10) % 2;
    let character = tick % 41 < 2 ? blinking : awake;
    if (isMerry) character = happy;
    drawSleeper(picture, character, breath);
    around(picture);
    drawFire(picture, tick);
    return picture;
  };
}

const camps = new WeakMap<Look, ReturnType<typeof setUpCamp>>();
/** Over the head, so that a tall hat fits. */
const NAP = { top: 8, width: 48, height: 56 };

/** The sleeper alone, in the frame of the portrait. */
export function drawNap(look: Look, tick: number, cat: CatLook | null = null) {
  const camp = camps.get(look) ?? setUpCamp(look);
  camps.set(look, camp);
  const picture = camp({
    tick, asleep: true, cat: cat ? 'blanket' : undefined, isCatSettled: true, catLook: cat ?? STRAY,
  }).crop(SLEEPER.left, NAP.top, NAP.width, NAP.height);
  drawFrame(picture, look.metal);
  drawGem(picture, look.metal);
  return picture;
}
