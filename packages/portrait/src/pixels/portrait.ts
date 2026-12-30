import { isWoven } from '@chroniques/common';
import {
  inLab, mix, rgb, tinted, type PixelGrid,
} from '@chroniques/common/pixels';
import { beardLayers } from './beard';
import { drawCandles, type DeathSaves } from './candles';
import {
  BANDAGE, BLINDFOLD, featureLayers, GLASSES, headLayers, WOUNDS, type Eyes, type FaceShape, type Glasses,
} from './face';
import {
  drawFrame, drawGem, type Casting, type Metal,
} from './frame';
import { hairLayers } from './hair';
import { heldLayers, type Held } from './held';
import type { Layer } from './layers';
import { lightSprite } from './light';
import type { Mood } from './mood';
import {
  hatLayers, overLayers, topLayers, trouserLayers,
} from './outfit';
import { paintScene, type SceneName } from './scenes';
import { drawSprite } from './sprite';

interface Garment {
  style: string;
  color: string;
}

export interface Look {
  shape: FaceShape;
  skin: string;
  /** The skin in the shadow. */
  shade: string;
  hair: string;
  hairStyle: string;
  beardStyle: string;
  feminine: boolean;
  /** Without one, the usual face of the species. */
  mood?: Mood;
  hat: Garment;
  glasses: Glasses;
  shirt: Garment;
  trousers: Garment;
  /** Over the clothes. Without a colour, that of its making. */
  over: { style: string; color?: string };
  held: Held;
  scene: SceneName;
  metal: Metal;
  health: 'well' | 'hurt' | 'down';
  inspired: boolean;
  /** Holding a spell. */
  focused: boolean;
  /** The conditions of the character. Some of them can be seen. */
  conditions: readonly string[];
  /** At 0 hit points, the candles that watch over them. */
  deathSaves?: DeathSaves;
  /** Something of their own, that an application knows of them: on their face, or beside them. */
  keepsake?: { face?: readonly Layer[]; beside?: { picture: PixelGrid; x: number; y: number } } | null;
}

/** Something that happens to the character, and how far it has gone. */
type Happening =
  /** At 0 hit points the colours leave, from the top. They come back from the feet. From 0 to 1. */
  | { kind: 'falling' | 'waking'; at: number }
  /** Green lights go up around a character who heals. In pictures. */
  | { kind: 'mending'; at: number }
  /** A bead of sweat runs down the temple. In pictures. */
  | { kind: 'ashamed'; at: number }
  /** A new level casts the frame again. */
  | { kind: 'rising'; casting: Casting };

export interface Pose {
  eyes: Eyes;
  /** How far off the ground, in pixels. */
  lift: number;
  /** Asleep by the fire, at this moment of the night. */
  nap?: number;
  /** How far a blow pushes the character aside, in pixels. */
  shift?: number;
  /** White for an instant, as a blow lands. */
  isStruck?: boolean;
  happening?: Happening;
  /** The candles of a character at 0 hit points: how many have been lit since the fall, and the moment of their dance. */
  candles?: { tick: number; lit?: number };
  /** For a while, something else stands there, or covers whoever does. */
  disguise?: { instead?: PixelGrid | null; cover?: (picture: PixelGrid) => void };
}

export const AT_REST: Pose = { eyes: 'open', lift: 0 };
/** At 0 hit points, nothing makes the character move. */
const LYING: Pose = { eyes: 'shut', lift: 0 };

/** The head and shoulders, once the picture is too small for the clothes. */
const BUST = { left: 8, size: 32 };
/** Above it, what sticks out of the frame, such as a hat or horns, passes in front. */
const BUST_BRIM = 12;

const RIM_OF_INSPIRATION = '#ffd23f';
const RIM_OF_FOCUS = '#9fc0ff';
const RIM_OF_HEALTH = { well: null, hurt: '#ff5a4a', down: '#8a90b0' } as const;

/** Poison turns the skin green, and fear takes its colour away. */
function complexion({ skin, shade, conditions }: Look) {
  if (conditions.includes('poisoned')) return { skin: tinted(skin, '#7fb03c', 0.55), shade: tinted(shade, '#2f5a26', 0.6) };
  if (conditions.includes('frightened')) return { skin: tinted(skin, '#dfe8f2', 0.45), shade: tinted(shade, '#5c6a86', 0.4) };
  return { skin, shade };
}

function layersOf(person: Look, eyes: Eyes, armed: boolean): Layer[] {
  // Even who sulks smiles when something good happens.
  const look = { ...person, ...complexion(person), mood: person.mood && eyes === 'happy' ? 'smile' as const : person.mood };
  const {
    hat, shirt, trousers, skin,
  } = look;
  const hurt = look.health === 'hurt';
  const hair = hairLayers({ ...look, style: look.hairStyle, hat: hat.style });
  const beard = beardLayers({ ...look, style: look.beardStyle });
  return [
    ...hair.behind,
    ...headLayers({ ...look, eyes }),
    ...hair.front,
    ...featureLayers({ ...look, eyes }, beard.face),
    ...(look.keepsake?.face ?? []),
    ...(look.conditions.includes('blinded') ? BLINDFOLD : GLASSES[look.glasses]),
    ...(hurt ? BANDAGE : []),
    ...hair.crest,
    ...hatLayers(hat.style, hat.color),
    ...trouserLayers(trousers.style, trousers.color, skin),
    ...topLayers(shirt.style, shirt.color, skin),
    ...overLayers(look.over.style, look.over.color),
    ...hair.overClothes,
    ...beard.overClothes,
    ...(hurt ? WOUNDS : []),
    ...(armed ? heldLayers(look.held, shirt.color) : []),
  ];
}

const drain = (picture: PixelGrid, color: number, veil: string) => picture.map((pixel) => mix(
  inLab(pixel, ([lightness, a, b]) => [lightness * 0.8, a * color, b * color]),
  rgb(veil),
  0.18,
));

/** Red closes in from the edges. */
const redden = (picture: PixelGrid) => picture.map((pixel, x, y) => {
  const distance = Math.hypot((x - 24) / 24, (y - 26) / 28);
  return isWoven(x, y, (distance - 0.45) / 0.7) ? mix(pixel, rgb('#a3122b'), 0.7) : mix(pixel, rgb('#3a0f22'), 0.25);
});

/** Grey all the way through, and lit like a statue. */
const petrify = (picture: PixelGrid) => picture.map((pixel) => inLab(pixel, ([lightness, a, b]) => [0.16 + lightness * 0.72, a * 0.06, b * 0.06 - 0.006]));

/** What lights the character from the side: how they are doing, or else their place. */
export const lightOn = (look: Look) => RIM_OF_HEALTH[look.health] ?? (look.focused ? RIM_OF_FOCUS : null) ?? (look.inspired ? RIM_OF_INSPIRATION : paintScene(look.scene).rim);

/** Where the character stands, as they see it. */
export function placeOf({
  scene, health, inspired, focused,
}: Look, lift = 0) {
  let picture = paintScene(scene).picture.map((pixel) => pixel);
  if (health === 'down') picture = drain(picture, 0.12, '#1b1c38');
  if (health === 'hurt') picture = redden(picture);
  if (inspired && health !== 'down') picture.glow(24, 22, 26, '#ffd65c', 1.25);
  if (focused) picture.glow(24, 26, 25, '#7fa8ff', inspired ? 0.7 : 1.1);
  // The shadow of the feet, smaller while they are in the air.
  const reach = 15 - lift;
  picture.fill(9, 51, 30, 4, (x, y) => {
    const below = picture.at(x, y);
    return below && Math.hypot((x - 24) / reach, (y - 53) / 2.2) < 1 ? mix(below, [20, 10, 30], 0.55) : null;
  });
  return picture;
}

/** The place shows through. */
const fade = (character: PixelGrid, place: PixelGrid, lift: number) => character.map((pixel, x, y) => mix(place.at(x, y - lift) ?? pixel, pixel, 0.34));

type Glint = readonly [near: string, far: string];
const GOLDEN: Glint = ['#ffe58a', '#e8a93a'];
const ARCANE: Glint = ['#d5e4ff', '#7fa8ff'];

function sparkle(picture: PixelGrid, x: number, y: number, reach: number, [near, far] = GOLDEN) {
  for (let step = -reach; step <= reach; step += 1) {
    const light = Math.abs(step) < reach ? near : far;
    picture.dots(light, [x + step, y], [x, y + step]);
  }
  picture.set(x, y, '#ffffff');
}

export function heart(picture: PixelGrid, x: number, y: number) {
  picture.rect(x, y + 1, 5, 1, '#ff5f93');
  picture.dots('#ff5f93', [x + 1, y], [x + 3, y], [x + 1, y + 2], [x + 2, y + 2], [x + 3, y + 2], [x + 2, y + 3]);
  picture.set(x + 1, y + 1, '#ffd0de');
}

/** What floats around the character: the spell they hold, or what they suffer. */
function drawSigns(picture: PixelGrid, { inspired, focused, conditions }: Look) {
  if (inspired) for (const [x, y, reach] of [[7, 13, 2], [41, 8, 3], [42, 27, 1], [6, 30, 1]]) sparkle(picture, x, y, reach);
  if (focused) for (const [x, y, reach] of [[5, 21, 2], [43, 19, 2], [8, 7, 1], [40, 35, 1], [6, 38, 1]]) sparkle(picture, x, y, reach, ARCANE);
  if (conditions.includes('charmed')) for (const [x, y] of [[4, 9], [39, 13], [37, 3]]) heart(picture, x, y);
  if (conditions.includes('poisoned')) for (const [x, y, size] of [[8, 15, 2], [10, 9, 1], [38, 11, 2], [40, 6, 1], [37, 18, 1]]) picture.rect(x, y, size, size, '#b4ea5e');
  if (conditions.includes('stunned')) for (const [x, y] of [[14, 6], [24, 4], [34, 6]]) sparkle(picture, x, y, 1);
}

/** What is drawn of a character is kept: a scene shows the same drawings over and over. */
const keptLooks = new WeakMap<Look, Map<string, unknown>>();

function keep<Kept>(look: Look, name: string, make: () => Kept): Kept {
  const kept = keptLooks.get(look) ?? new Map<string, unknown>();
  keptLooks.set(look, kept);
  if (!kept.has(name)) kept.set(name, make());
  return kept.get(name) as Kept;
}

/** The character alone, lit by the place, in the state the sheet gives them. */
export function drawCharacter(look: Look, { pose, isArmed, light }: { pose: Pose; isArmed: boolean; light: string }): PixelGrid {
  const down = look.health === 'down';
  const { eyes } = down || look.conditions.includes('unconscious') ? LYING : pose;
  return keep(look, `${eyes} ${isArmed} ${light}`, () => {
    const character = lightSprite(drawSprite(layersOf(look, eyes, isArmed)), rgb(light));
    const drained = down ? drain(character, 0.3, '#2a2c52') : character;
    return look.conditions.includes('petrified') ? petrify(drained) : drained;
  });
}

const withHealth = (look: Look, health: Look['health']) => (look.health === health ? look : keep(look, health, () => ({ ...look, health })));

const HEALING: Glint = ['#d9ffc2', '#5fdc6e'];

function drawHappening(picture: PixelGrid, happening: Happening) {
  if (happening.kind === 'mending') {
    for (const [x, start, reach] of [[9, 0, 3], [38, 1, 3], [16, 3, 2], [32, 4, 1], [6, 5, 1], [42, 6, 1], [24, 2, 1]]) {
      const age = happening.at - start;
      if (age >= 0 && age < 6) sparkle(picture, x, 46 - age * 6, age > 3 ? 1 : reach, HEALING);
    }
  }
  if (happening.kind === 'ashamed') {
    const [x, y] = [35, 7 + Math.min(happening.at, 8)];
    picture.rect(x, y, 3, 4, '#1d2a4a');
    picture.rect(x + 1, y - 2, 1, 2, '#1d2a4a');
    picture.rect(x, y + 1, 3, 2, '#7fc8ff');
    picture.rect(x + 1, y - 1, 1, 5, '#7fc8ff');
    picture.set(x + 1, y + 1, '#ffffff');
  }
}

function paint(look: Look, bust: boolean, pose: Pose): PixelGrid {
  const {
    happening, shift = 0, candles, disguise,
  } = pose;
  const down = look.health === 'down';
  const light = lightOn(look);
  const { lift } = down || look.conditions.includes('unconscious') ? LYING : pose;
  let character = disguise?.instead ?? drawCharacter(look, { pose, isArmed: !bust, light });
  let picture = placeOf(look, lift);
  if (look.conditions.includes('invisible')) character = fade(character, picture, lift);
  if (pose.isStruck) character = character.map((pixel) => mix(pixel, [255, 255, 255], 0.85));

  if (bust) {
    const { left, size } = BUST;
    picture = picture.crop(left, 0, size, size);
    drawFrame(picture, look.metal);
    const inside = (x: number, y: number) => y < BUST_BRIM || (y < size - 3 && x > 1 && x < size - 2);
    picture.fill(0, 0, size, size, (x, y) => (inside(x, y) ? character.at(x + left, y) : null));
  } else {
    drawFrame(picture, look.metal, happening?.kind === 'rising' ? happening.casting : undefined);
    picture.stamp(character, shift, -lift);
    const beside = look.keepsake?.beside;
    if (beside && !disguise?.instead) picture.stamp(beside.picture, beside.x + shift, beside.y - lift);
    disguise?.cover?.(picture);
    if (!down) drawSigns(picture, look);
    else if (look.deathSaves) drawCandles(picture, look.deathSaves, candles);
    if (happening) drawHappening(picture, happening);
  }
  // The gem is only set once the metal has met at the foot.
  drawGem(picture, happening?.kind === 'rising' && happening.casting.at < 0.94 ? happening.casting.from : look.metal);
  return picture;
}

const MELTS_OVER = 14;

/** Between life and death: the two pictures of the character, one flowing into the other. */
function drawPassage(look: Look, kind: 'falling' | 'waking', at: number): PixelGrid {
  const [alive, down] = keep(look, kind, () => [
    paint(withHealth(look, kind === 'falling' ? 'hurt' : look.health), false, LYING),
    paint(withHealth(look, 'down'), false, { ...LYING, candles: { tick: 0, lit: 0 } }),
  ]);
  const [from, to] = kind === 'falling' ? [alive, down] : [down, alive];
  const front = at * (from.height + MELTS_OVER);
  return from.map((pixel, x, y) => {
    const way = kind === 'falling' ? y : from.height - 1 - y;
    return isWoven(x, y, (front - way) / MELTS_OVER) ? to.at(x, y) ?? pixel : pixel;
  });
}

/** The character in their place. */
export function drawPortrait(look: Look, { bust = false, pose = AT_REST }: { bust?: boolean; pose?: Pose } = {}): PixelGrid {
  const { happening } = pose;
  if (happening?.kind === 'falling' && happening.at === 0) return paint(withHealth(look, 'hurt'), bust, pose);
  if (happening?.kind === 'falling' || happening?.kind === 'waking') return drawPassage(look, happening.kind, happening.at);
  return paint(look, bust, pose);
}
