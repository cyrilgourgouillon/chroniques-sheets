import { shaded } from '@chroniques/common/pixels';
import { GAZES, RACES } from './choices';
import {
  CLOTHING_COLORS, colorIn, HAIR_COLORS, isClothingColor, SKIN_COLORS, type ClothingColor,
} from './colors';
import type { FaceShape } from './pixels/face';
import { metalOf } from './pixels/frame';
import { isMood } from './pixels/mood';
import type { Look } from './pixels/portrait';
import { isSceneName, type SceneName } from './pixels/scenes';

/** The flat fields of a sheet. They come from a file that anyone can edit. */
export type Fields = Readonly<Record<string, unknown>>;

export function textOf(value: unknown): string {
  if (typeof value === 'string') return value;
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
}

/** Species names (lower case, without accents) → drawing. */
const SPECIES: Record<string, FaceShape> = {
  'half-elf': 'elf',
  'half-elfe': 'elf',
  'half-orc': 'orc',
  halfelin: 'halfling',
  'demi-elfe': 'elf',
  'demi-elf': 'elf',
  'demi-orc': 'orc',
  halfling: 'halfling',
  tieffelin: 'tiefling',
  nain: 'dwarf',
  elfe: 'elf',
  gnome: 'gnome',
  humain: 'human',
  human: 'human',
  elf: 'elf',
  dwarf: 'dwarf',
  orc: 'orc',
  tiefling: 'tiefling',
  // Species without a sprite of their own, mapped to the closest silhouette:
  // aasimar look human (their celestial glow has no pixel equivalent);
  aasimar: 'human',
  drakeide: 'dragonborn',
  dragonborn: 'dragonborn',
  // goliaths are bald, heavy-set humans in silhouette — tusks or a beard would be wrong.
  goliath: 'human',
};

export const plain = (value: unknown) => String(value ?? '')
  .trim()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('fr');

/** The model that was chosen, or `auto` when it follows the species. */
export function chosenRace(value: unknown): FaceShape | 'auto' {
  if (value === 'half-elf') return 'elf';
  if (value === 'half-orc') return 'orc';
  return RACES.find((race) => race.value === value)?.value ?? 'auto';
}

export function raceOf(fields: Fields) {
  const chosen = chosenRace(fields.avatar_race);
  const species = plain(fields.espece).replace(/^demi[- ]/, 'demi-');
  const shape = chosen === 'auto' && Object.hasOwn(SPECIES, species) ? SPECIES[species] : chosen;
  return RACES.find(({ value }) => value === shape) ?? RACES[0];
}

/** Where each class is at home, by the start of its French or English name. */
const CLASS_SCENES: readonly [scene: SceneName, names: readonly string[]][] = [
  ['tower', ['magicien', 'wizard', 'ensorceleu', 'sorcerer', 'occultiste', 'warlock', 'necromanc']],
  ['forest', ['rodeu', 'ranger', 'druid', 'roublard', 'rogue', 'assassin']],
  ['forge', ['guerrier', 'fighter', 'artificier', 'artificer']],
  ['tavern', ['bard']],
  ['steppe', ['barbar', 'moine', 'monk']],
];

/** The scene the player chose, or the one of the first class named. */
export function sceneFor(fields: Fields): SceneName {
  if (isSceneName(fields.avatar_scene)) return fields.avatar_scene;
  for (const word of plain(fields.classe).split(/[^a-z]+/)) {
    const home = word && CLASS_SCENES.find(([, names]) => names.some((name) => word.startsWith(name)));
    if (home) return home[0];
  }
  return 'road';
}

const SPECIES_SHADES: Partial<Record<FaceShape, string>> = { orc: '#34452e', dragonborn: '#6b2f26' };

export const clothingColorOf = (value: unknown, usual: ClothingColor): ClothingColor => (isClothingColor(value) ? value : usual);
const paintOf = (value: unknown) => (isClothingColor(value) ? CLOTHING_COLORS[value].color : undefined);

/**
 * What was chosen in the workshop, for somebody in good health. An answer that is not known here is left out of the
 * drawing, and stays in the sheet.
 */
export function appearanceOf(fields: Fields): Look {
  const race = raceOf(fields);
  const skin = colorIn(SKIN_COLORS, fields.avatar_skin_color);
  const wears = (field: string) => textOf(fields[field]);
  return {
    shape: race.value,
    skin: skin ?? race.skin,
    shade: skin ? shaded(skin) : SPECIES_SHADES[race.value] ?? '#713e43',
    hair: colorIn(HAIR_COLORS, fields.avatar_hair_color) ?? race.hair,
    hairStyle: wears('avatar_hair_style'),
    beardStyle: wears('avatar_beard_style'),
    feminine: fields.avatar_gender === 'female',
    mood: isMood(fields.avatar_mood) ? fields.avatar_mood : undefined,
    hat: { style: wears('avatar_hat_style'), color: CLOTHING_COLORS[clothingColorOf(fields.avatar_hat_color, 'gold')].color },
    glasses: GAZES.find(({ value }) => value === fields.avatar_glasses)?.value ?? 'none',
    shirt: { style: wears('avatar_shirt_style') || 'tunic', color: CLOTHING_COLORS[clothingColorOf(fields.avatar_shirt_color, 'teal')].color },
    trousers: { style: wears('avatar_trousers_style') || 'straight', color: CLOTHING_COLORS[clothingColorOf(fields.avatar_trousers_color, 'plum')].trousers },
    over: { style: wears('avatar_over'), color: paintOf(fields.avatar_over_color) },
    held: {
      main: wears('avatar_weapon'), mainColor: paintOf(fields.avatar_weapon_color), second: wears('avatar_second_item'), secondColor: paintOf(fields.avatar_second_item_color),
    },
    scene: sceneFor(fields),
    metal: metalOf(Number.parseInt(textOf(fields.niveau), 10)),
    health: 'well',
    inspired: false,
    focused: false,
    conditions: [],
  };
}

/** The colours of the model, before the player chooses others. */
export const modelColors = (fields: Fields) => {
  const { skin, hair } = raceOf(fields);
  return { skin, hair };
};

/** The usual answers of somebody whose sheet leaves them to the model. */
export function usualOf(fields: Fields) {
  const { value: race } = raceOf(fields);
  const isFeminine = fields.avatar_gender === 'female';
  const beards: Partial<Record<FaceShape, string>> = { dwarf: 'full', gnome: 'short' };
  return { hairStyle: isFeminine ? 'long' : 'short', beardStyle: (!isFeminine && beards[race]) || 'none' };
}

/** What a sheet leaves to the species or to the class, told once and for all: elsewhere, it would become something else. */
export function settledLook(fields: Fields) {
  const { hairStyle, beardStyle } = usualOf(fields);
  const told = (field: string, otherwise: string) => {
    const text = textOf(fields[field]);
    return text && text !== 'default' ? text : otherwise;
  };
  return {
    avatar_gender: fields.avatar_gender === 'female' ? 'female' : 'male',
    avatar_race: raceOf(fields).value,
    avatar_hair_style: told('avatar_hair_style', hairStyle),
    avatar_beard_style: told('avatar_beard_style', beardStyle),
    avatar_scene: sceneFor(fields),
  };
}
