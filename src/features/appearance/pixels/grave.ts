import { isWoven } from '@/shared/utils/weave';
import {
  catWalking, sittingCat, sleepingCat, type CatLook,
} from './cat';
import { mix, rgb } from './color';
import { INK } from './layers';
import { lightSprite } from './light';
import { hatLayers, weaponLayers } from './outfit';
import { PixelGrid } from './PixelGrid';
import type { Look } from './portrait';
import { drawRows } from './rows';
import { pine } from './scenes';
import { drawSprite } from './sprite';

/** A small hill on its own. There is no sky in the drawing: it lies on that of the page. */
export const HILL = { width: 128, height: 84 };
const MIDDLE = 64;
const REACH = 55;
const STONE = {
  left: 50, top: 24, width: 29, foot: 59, shoulder: 13,
};
const CENTER = STONE.left + STONE.width / 2 - 0.5;
/** The weapon stands in the ground here. */
const PLANTED = { x: 88, foot: 58 };

/** The candles of the portrait go out one by one, then the stone comes out of the dark. */
const BLOWN_OUT = [5, 10, 15];
const STONE_AT = 15;
const STONE_LASTS = 16;
const CAT_AT = 38;
const CAT_LAIR = 8;
const CAT_PLACE = 31;
const CAT_PACE = 1.1;
const CAT_SITS = CAT_AT + Math.ceil((CAT_PLACE - CAT_LAIR) / CAT_PACE);

/** One day after the other, in pictures. It starts at night, and the first morning is not far. */
const [DAWN, NOON, DUSK, NIGHT_FALLEN, CYCLE] = [0, 40, 180, 220, 330];
export const FIRST_DAWN = 84;
const hourOf = (tick: number) => (tick + CYCLE - FIRST_DAWN) % CYCLE;
/** A morning with everything in its place. */
export const AT_PEACE = FIRST_DAWN + 100;

const ramp = (value: number, from: number, to: number) => Math.min(1, Math.max(0, (value - from) / (to - from)));

/** What the sky looks like: how much day there is in it, and how much of the gold of a morning or of an evening. From 0 to 1. */
export function skyAt(tick: number) {
  const hour = hourOf(tick);
  const day = Math.min(ramp(hour, DAWN, NOON), 1 - ramp(hour, DUSK, NIGHT_FALLEN));
  return { day, gold: Math.sin(day * Math.PI) };
}

type Pair = readonly [plain: string, lit: string];
type Trio = readonly [string, string, string];

/** The colours of the hill at one moment of the day. */
interface Light {
  pines: Pair;
  grass: Trio;
  tuft: string;
  trunk: string;
  stone: readonly [edge: string, dark: string, plain: string, lit: string];
  rim: string;
}

const NIGHT: Light = {
  pines: ['#16304a', '#22455f'], grass: ['#35616a', '#284c5b', '#1d3a4a'], tuft: '#4f7f7c', trunk: '#352c37', stone: ['#1c1d2e', '#4a5070', '#6d7597', '#aab4d8'], rim: '#cfd9ff',
};
const DAY: Light = {
  pines: ['#357a51', '#5fa85a'], grass: ['#9fc968', '#6aa656', '#47814d'], tuft: '#d3e58a', trunk: '#80553f', stone: ['#4a3f50', '#8b8090', '#b9adb2', '#fbeedd'], rim: '#fff0cf',
};

const surface = (x: number) => Math.round(54 + ((x - MIDDLE) / REACH) ** 2 * 8);
/** Rounded underneath, with a fringe of grass. */
const underside = (x: number) => {
  const share = Math.abs(x - MIDDLE) / REACH;
  return share > 1 ? 0 : Math.round(surface(x) + 5 + 19 * Math.sqrt(1 - share ** 2) + ((x * 5) % 3));
};

/** The lawn goes all the way down, darker as it turns away from the sky. */
function drawHill(light: Light) {
  const picture = new PixelGrid(HILL.width, HILL.height);
  const [lit, plain, shade] = light.grass;
  picture.fill(MIDDLE - REACH, 50, REACH * 2 + 1, HILL.height - 50, (x, y) => {
    const depth = y - surface(x);
    const bottom = underside(x);
    if (depth < 0 || y > bottom) return null;
    if (depth === 0) return light.tuft;
    const share = depth / (bottom - surface(x));
    // Blades that catch the light, here and there.
    if ((x * 7 + y * 11) % 37 === 0) return share < 0.6 ? light.tuft : plain;
    if (share < 0.45) return isWoven(x, y, share / 0.45) ? plain : lit;
    return isWoven(x, y, (share - 0.45) / 0.5) ? shade : plain;
  });
  for (let x = MIDDLE - REACH + 3; x < MIDDLE + REACH; x += 5) picture.set(x, surface(x) - 1 - (x % 2), light.tuft);
  return picture;
}

/** They stand at both ends of the hill. The cat comes from behind them. */
function drawPines(light: Light) {
  const picture = new PixelGrid(HILL.width, HILL.height);
  for (const [x, height] of [[13, 19], [23, 31], [106, 25], [115, 16]]) {
    picture.rect(x - 1, surface(x) - 1, 2, 4, light.trunk);
    pine(picture, x, surface(x) + 1, height, ...light.pines);
  }
  return picture;
}

/** The star of the app, cut in the stone. */
const CARVING = ['...x...', '...x...', '.x.x.x.', '..xxx..', 'xxxxxxx', '..xxx..', '.x.x.x.', '...x...', '...x...'];

function drawStone(picture: PixelGrid, light: Light) {
  const [edge, dark, plain, lit] = light.stone;
  const {
    left, top, width, foot, shoulder,
  } = STONE;
  picture.fill(left, top, width, foot - top, (x, y) => {
    const reach = y < top + shoulder ? Math.sqrt(Math.max(0, 1 - ((top + shoulder - y) / shoulder) ** 2)) * (width / 2) : width / 2;
    const side = reach - Math.abs(x - CENTER);
    if (side < 0) return null;
    if (side < 1.1 || y === top) return edge;
    if (side < 2.4) return x > CENTER || y < top + 6 ? lit : dark;
    return (x * 7 + y * 11) % 29 === 0 || (x > left + 20 && y > top + 18 && (x + y) % 9 === 0) ? dark : plain;
  });
  picture.dots(edge, [left + 24, top + 16], [left + 23, top + 17], [left + 23, top + 18], [left + 22, top + 19], [left + 22, top + 20]);
  CARVING.forEach((row, y) => [...row].forEach((mark, x) => { if (mark === 'x') picture.set(left + 11 + x, top + 7 + y, edge); }));
  // Too worn to be read from here: the words are above.
  for (const [y, length] of [[20, 17], [23, 11], [26, 14]]) {
    for (let x = 0; x < length; x += 1) if ((x * 5 + y) % 6) picture.set(Math.round(CENTER + 0.5 - length / 2) + x, top + y, dark);
  }
}

/** A few blades in front of whatever stands in the lawn. */
function drawBlades(picture: PixelGrid, light: Light, from: number, to: number, foot: number) {
  for (let x = from; x <= to; x += 1) {
    if ((x * 5) % 3) picture.set(x, foot, x % 2 ? light.grass[0] : light.tuft);
    if (x % 4 === 1) picture.set(x, foot - 1, light.tuft);
  }
}

/** What is drawn between two columns, without the void around it. */
function trimmed(picture: PixelGrid, [from, to]: readonly [number, number] = [0, picture.width]) {
  const drawn = picture.pixels.flatMap((pixel, index) => {
    const x = index % picture.width;
    return pixel && x >= from && x < to ? [[x, Math.floor(index / picture.width)]] : [];
  });
  if (!drawn.length) return null;
  const [columns, rows] = [drawn.map(([x]) => x), drawn.map(([, y]) => y)];
  const [left, top] = [Math.min(...columns), Math.min(...rows)];
  return picture.crop(left, top, Math.max(...columns) - left + 1, Math.max(...rows) - top + 1);
}

const upsideDown = (picture: PixelGrid) => {
  const turned = new PixelGrid(picture.width, picture.height);
  turned.fill(0, 0, picture.width, picture.height, (x, y) => picture.at(x, picture.height - 1 - y));
  return turned;
};

/** A blade goes into the ground by its point. Anything else stands on its foot. */
const BLADES = ['sword_one', 'sword_two', 'sword_shield'];
const BURIED = 5;
/** Where the weapon is in the drawing of the character, when something else is held too: the shield, the arrow. */
const HELD_AT: Partial<Record<string, readonly [number, number]>> = { sword_shield: [24, 48], bow: [0, 15] };
/** They go down over the stone, as over a head. */
const ENVELOPING = ['hood', 'helmet'];

/** The stone with what they leave behind: their hat on it, and their weapon beside. */
function drawTomb(look: Look, light: Light) {
  const picture = new PixelGrid(HILL.width, HILL.height);
  drawStone(picture, light);
  const draw = (layers: ReturnType<typeof hatLayers>) => lightSprite(drawSprite(layers), rgb(light.rim));
  const hat = trimmed(draw(hatLayers(look.hat.style, look.hat.color)));
  if (hat) picture.stamp(hat, Math.round(CENTER + 0.5 - hat.width / 2), STONE.top + (ENVELOPING.includes(look.hat.style) ? -3 : 4 - hat.height));
  const weapon = trimmed(draw(weaponLayers(look.weapon, look.shirt.color)), HELD_AT[look.weapon]);
  if (weapon) {
    const isBlade = BLADES.includes(look.weapon);
    const standing = (isBlade ? upsideDown(weapon) : weapon).crop(0, 0, weapon.width, weapon.height - (isBlade ? BURIED : 1));
    picture.stamp(standing, PLANTED.x - Math.floor(standing.width / 2), PLANTED.foot - standing.height);
    drawBlades(picture, light, PLANTED.x - 4, PLANTED.x + 4, PLANTED.foot - 1);
  }
  drawBlades(picture, light, STONE.left - 1, STONE.left + STONE.width, STONE.foot - 1);
  return picture;
}

/** A light around a body of the sky, in dots: whatever the page has behind shows between them. */
function drawHalo(picture: PixelGrid, x: number, y: number, radius: number, color: string, strength: number) {
  picture.fill(Math.floor(x - radius), Math.floor(y - radius), radius * 2 + 1, radius * 2 + 1, (column, row) => (isWoven(column, row, (1 - Math.hypot(column - x, row - y) / radius) * strength) ? color : null));
}

/** From one end of the hill to the other, and behind it at both ends of the way. */
const wayAcross = (share: number) => [14 + share * 100, 64 - Math.sin(share * Math.PI) * 51] as const;

function drawSunAndMoon(picture: PixelGrid, hour: number) {
  const sun = ramp(hour, DAWN, NIGHT_FALLEN);
  if (sun > 0 && sun < 1) {
    const [x, y] = wayAcross(sun);
    drawHalo(picture, x, y, 17, '#ffe08a', 0.75);
    picture.fill(Math.floor(x - 8), Math.floor(y - 8), 17, 17, (column, row) => (Math.hypot(column - x, row - y) < 7 ? '#fff3b8' : null));
  }
  // It rises with the dusk, and sets with the next dawn.
  const moon = ((hour - DUSK + CYCLE) % CYCLE) / (CYCLE - DUSK + NOON);
  if (moon < 1) {
    const [x, y] = wayAcross(moon);
    drawHalo(picture, x, y, 14, '#8ea0e0', 0.6);
    picture.fill(Math.floor(x - 8), Math.floor(y - 8), 17, 17, (column, row) => {
      if (Math.hypot(column - x, row - y) > 6.6) return null;
      const isCrater = Math.hypot(column - x + 2.4, row - y + 1.6) < 1.7 || Math.hypot(column - x - 2.4, row - y - 2) < 1.4;
      return isCrater ? '#d9d3b4' : '#f6f1d4';
    });
  }
}

const DIE = drawRows(['..ooo..', '.orlro.', 'orllrdo', 'orlwrdo', 'orrrddo', '.orddo.', '..ooo..'], {
  o: '#3a0c1e', r: '#d8354a', l: '#ff8a7a', d: '#97203c', w: '#ffe9c4',
});
const BUTTERFLY = [['aa.aa', 'ayoya', '.aoa.', '.y.y.'], ['.a.a.', '.yoy.', '..o..', '.....']].map((rows) => drawRows(rows, { o: INK, a: '#ff8f3a', y: '#ffe9a0' }));
const FLOWERS = [[49, 63, '#ffffff'], [83, 62, '#ffffff'], [95, 60, '#f29ac0'], [58, 65, '#f29ac0'], [90, 64, '#ffd75e'], [29, 61, '#ffffff'], [72, 65, '#ffffff'], [101, 62, '#ffd75e'], [41, 69, '#ffd75e'], [66, 72, '#f29ac0'], [84, 70, '#ffffff'], [53, 74, '#ffffff'], [97, 68, '#f29ac0'], [27, 67, '#f29ac0']] as const;

/** They burn when the scene begins. Their smoke lasts until the morning. */
function drawCandles(picture: PixelGrid, tick: number, day: number) {
  for (const [index, [x, height]] of ([[54, 6], [64, 4], [74, 7]] as const).entries()) {
    const top = 62 - height;
    const edge = mix(rgb(NIGHT.stone[0]), rgb(DAY.stone[0]), day);
    picture.rect(x - 2, top, 5, height + 1, edge);
    picture.rect(x - 1, top, 3, height, mix(rgb('#c9bfae'), rgb('#f8ecd2'), day));
    picture.set(x, top - 1, edge);
    const since = tick - BLOWN_OUT[index];
    if (since < 0) {
      drawHalo(picture, x, top - 3, 9, '#e8963f', 0.5);
      picture.rect(x, top - 4 + (tick % 2), 1, 3 - (tick % 2), '#ffd45e');
      picture.set(x, top - 2, '#fff3b8');
    } else if (tick < FIRST_DAWN + 16) {
      for (let puff = 0; puff < 7; puff += 1) {
        const rise = puff * 2 + (tick % 2);
        const sway = Math.round(Math.sin((tick + puff * 3 + index * 4) * 0.35) * puff * 0.35);
        if (rise < since) picture.set(x + sway, top - 3 - rise, mix(picture.at(x + sway, top - 3 - rise) ?? rgb('#39447a'), rgb('#b9c3e6'), Math.max(0.12, 0.6 - puff * 0.08)));
      }
    }
  }
}

/** They open with the day, one after the other, and close with the night. */
function drawFlowers(picture: PixelGrid, day: number) {
  for (const [index, [x, y, petal]] of FLOWERS.entries()) {
    const openness = day - 0.3 - index * 0.045;
    if (openness > -0.2) picture.set(x, y, openness > 0 ? '#ffb63b' : '#d7e08a');
    if (openness > 0) picture.dots(petal, [x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]);
  }
}

const [VISITS_AT, LANDS_AT, LEAVES_AT, IS_GONE_AT] = [NOON, NOON + 34, DUSK - 34, DUSK];

/** Each day, for a while. */
function drawButterfly(picture: PixelGrid, tick: number, restsAt: number) {
  const hour = hourOf(tick);
  if (hour < VISITS_AT || hour >= IS_GONE_AT) return;
  const away = Math.max(0, LANDS_AT - hour, hour - LEAVES_AT);
  const x = PLANTED.x - 2 + away * 1.2 + (away ? Math.sin(tick * 0.4) * 4 : 0);
  const y = restsAt - away * 0.8 + (away ? Math.sin(tick * 0.6) * 4 : 0);
  picture.stamp(BUTTERFLY[Math.floor(tick / (away ? 1 : 7)) % 2], Math.round(x), Math.round(y));
}

/** It brings back what it once took, keeps watch at night, and sleeps by day. */
function drawMourner(picture: PixelGrid, cat: CatLook, tick: number, day: number, tint: (part: PixelGrid) => PixelGrid) {
  if (tick < CAT_AT) return;
  if (tick < CAT_SITS) {
    const left = Math.round(CAT_LAIR + (tick - CAT_AT) * CAT_PACE);
    const pose = catWalking(cat, tick).mirrored();
    const feet = surface(left + 9) + 4;
    picture.stamp(tint(DIE), left + 16, feet - 9);
    picture.stamp(tint(pose), left, feet - pose.height + 1);
    return;
  }
  const pose = day < 1 ? sittingCat(cat, tick, CAT_PLACE, 62, tick % 41 < 2) : sleepingCat(cat, tick, CAT_PLACE - 5, 63);
  picture.stamp(tint(DIE), 47, 58);
  picture.stamp(tint(pose.picture), pose.x, pose.y);
}

const drawn = new Map<string, PixelGrid>();
/** What does not depend on the character is only drawn once. */
function shared(name: string, draw: () => PixelGrid) {
  const picture = drawn.get(name) ?? draw();
  drawn.set(name, picture);
  return picture;
}

/** From the colours of the night to those of the day, for two drawings of the same shape. */
const between = (from: PixelGrid, to: PixelGrid, share: number) => from.map((pixel, x, y) => mix(pixel, to.at(x, y) ?? pixel, share));

/** Three failures: a small hill, on which the nights and the days go by. Each picture comes at the pace of its tick. */
export function setUpGrave(look: Look) {
  const [night, day] = [drawTomb(look, NIGHT), drawTomb(look, DAY)];
  const weaponTop = night.pixels.findIndex((pixel, index) => pixel && Math.abs((index % HILL.width) - PLANTED.x) < 2);
  // Without a weapon, the butterfly stays by the shoulder of the stone.
  const restsAt = weaponTop < 0 ? 42 : Math.floor(weaponTop / HILL.width) - 3;
  return ({ tick, cat = null }: { tick: number; cat?: CatLook | null }) => {
    const { day: share } = skyAt(tick);
    const dusk = rgb('#1c2350');
    const tint = (part: PixelGrid) => part.map((pixel) => mix(pixel, dusk, 0.3 * (1 - share)));
    const picture = new PixelGrid(HILL.width, HILL.height);
    drawSunAndMoon(picture, hourOf(tick));
    picture.stamp(between(shared('hill night', () => drawHill(NIGHT)), shared('hill day', () => drawHill(DAY)), share));
    const appeared = (tick - STONE_AT) / STONE_LASTS;
    const tomb = between(night, day, share);
    picture.fill(0, 0, HILL.width, HILL.height, (x, y) => (isWoven(x, y, appeared) ? tomb.at(x, y) : null));
    drawFlowers(picture, share);
    drawCandles(picture, tick, share);
    const pines = between(shared('pines night', () => drawPines(NIGHT)), shared('pines day', () => drawPines(DAY)), share);
    // It comes out from behind them, then sits in front.
    if (tick >= CAT_SITS) picture.stamp(pines);
    if (cat) drawMourner(picture, cat, tick, share, tint);
    if (tick < CAT_SITS) picture.stamp(pines);
    drawButterfly(picture, tick, restsAt);
    return picture;
  };
}
