import type { ConditionName } from '@/features/character/model';
import { beardLayers } from './beard';
import {
  inLab, mix, rgb, tinted,
} from './color';
import {
  BANDAGE, BLINDFOLD, featureLayers, headLayers, WOUNDS, type Eyes, type FaceShape,
} from './face';
import { drawFrame, drawGem, type Metal } from './frame';
import { hairLayers } from './hair';
import type { Layer } from './layers';
import { lightSprite } from './light';
import {
  hatLayers, topLayers, trouserLayers, weaponLayers,
} from './outfit';
import { isWoven, PixelGrid } from './PixelGrid';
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
  hat: Garment;
  shirt: Garment;
  trousers: Garment;
  weapon: string;
  scene: SceneName;
  metal: Metal;
  health: 'well' | 'hurt' | 'down';
  inspired: boolean;
  /** Holding a spell. */
  focused: boolean;
  /** The conditions of the character. Some of them can be seen. */
  conditions: readonly ConditionName[];
}

export interface Pose {
  eyes: Eyes;
  /** How far off the ground, in pixels. */
  lift: number;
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
  const look = { ...person, ...complexion(person) };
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
    ...(look.conditions.includes('blinded') ? BLINDFOLD : []),
    ...(hurt ? BANDAGE : []),
    ...hair.crest,
    ...hatLayers(hat.style, hat.color),
    ...trouserLayers(trousers.style, trousers.color, skin),
    ...topLayers(shirt.style, shirt.color, skin),
    ...hair.overClothes,
    ...beard.overClothes,
    ...(hurt ? WOUNDS : []),
    ...(armed ? weaponLayers(look.weapon, shirt.color) : []),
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

function backdrop(scene: PixelGrid, { health, inspired, focused }: Look, lift: number) {
  let picture = scene.map((pixel) => pixel);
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

function heart(picture: PixelGrid, x: number, y: number) {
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

/** The character in their place, in the state the sheet gives them. */
export function drawPortrait(look: Look, { bust = false, pose = AT_REST }: { bust?: boolean; pose?: Pose } = {}): PixelGrid {
  const down = look.health === 'down';
  const { picture: scene, rim } = paintScene(look.scene);
  const light = RIM_OF_HEALTH[look.health] ?? (look.focused ? RIM_OF_FOCUS : null) ?? (look.inspired ? RIM_OF_INSPIRATION : rim);
  const { eyes, lift } = down || look.conditions.includes('unconscious') ? LYING : pose;
  let character = lightSprite(drawSprite(layersOf(look, eyes, !bust)), rgb(light));
  if (down) character = drain(character, 0.3, '#2a2c52');
  if (look.conditions.includes('petrified')) character = petrify(character);
  let picture = backdrop(scene, look, lift);
  if (look.conditions.includes('invisible')) character = fade(character, picture, lift);

  if (bust) {
    const { left, size } = BUST;
    picture = picture.crop(left, 0, size, size);
    drawFrame(picture, look.metal);
    const inside = (x: number, y: number) => y < BUST_BRIM || (y < size - 3 && x > 1 && x < size - 2);
    picture.fill(0, 0, size, size, (x, y) => (inside(x, y) ? character.at(x + left, y) : null));
  } else {
    drawFrame(picture, look.metal);
    picture.stamp(character, 0, -lift);
    if (!down) drawSigns(picture, look);
  }
  drawGem(picture, look.metal);
  return picture;
}
