import {
  activeConditions, characterLevel, DEATH_SAVE_FAILURE, DEATH_SAVE_SUCCESS, deathSaveMarks, hasInspiration, isDying,
} from '@/features/character/model';
import { getPreferences } from '@/shared/preferences';
import { fieldText } from '@/shared/sheet/fieldText';
import { concentrationSpell, readHitPoints } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import { shaded } from '@chroniques/dice-3d/pixels';
import { CLOTHING_COLORS, clothingColorKey } from './avatarColors';
import { metalOf } from './pixels/frame';
import type { Look } from './pixels/portrait';
import { isSceneName, type SceneName } from './pixels/scenes';

const RACES = [
  {
    value: 'human', label: 'Humain', labelKey: 'human' as const, skin: '#e9b58b', hair: '#533629',
  },
  {
    value: 'elf', label: 'Elfe', labelKey: 'elf' as const, skin: '#f1c5a0', hair: '#355f49',
  },
  {
    value: 'dwarf', label: 'Nain', labelKey: 'dwarf' as const, skin: '#d69b72', hair: '#74472f',
  },
  {
    value: 'halfling', label: 'Halfelin', labelKey: 'halfling' as const, skin: '#efbf94', hair: '#70442d',
  },
  {
    value: 'gnome', label: 'Gnome', labelKey: 'gnome' as const, skin: '#e7af88', hair: '#a95038',
  },
  {
    value: 'orc', label: 'Orc', labelKey: 'orc' as const, skin: '#7fa65d', hair: '#344b31',
  },
  {
    value: 'tiefling', label: 'Tieffelin', labelKey: 'tiefling' as const, skin: '#cb7772', hair: '#4a2949',
  },
  {
    value: 'dragonborn', label: 'Drakéide', labelKey: 'dragonborn' as const, skin: '#c0763c', hair: '#7a3f2a',
  },
] as const;

export const AVATAR_RACES = RACES.map(({ value, label, labelKey }) => ({ value, label, labelKey }));

export const AVATAR_GLASSES = [
  { value: 'none', labelKey: 'noGlasses' },
  { value: 'clear', labelKey: 'eyeglasses' },
  { value: 'sun', labelKey: 'sunglasses' },
] as const;

export const AVATAR_HAIR_COLORS = [
  { value: 'default', labelKey: 'modelHairColor', color: undefined },
  { value: 'black', labelKey: 'black', color: '#28232b' },
  { value: 'brown', labelKey: 'brown', color: '#684332' },
  { value: 'blond', labelKey: 'blondHair', color: '#d6b15e' },
  { value: 'copper', labelKey: 'copperHair', color: '#ac5134' },
  { value: 'silver', labelKey: 'silverHair', color: '#a7a8b4' },
  { value: 'white', labelKey: 'white', color: '#e9dfd3' },
  { value: 'teal', labelKey: 'emerald', color: '#39795e' },
  { value: 'plum', labelKey: 'amethyst', color: '#79578f' },
  { value: 'chestnut', labelKey: 'chestnut', color: '#935b38' },
  { value: 'ash', labelKey: 'ashBlond', color: '#aa967c' },
  { value: 'burgundy', labelKey: 'burgundy', color: '#752d46' },
  { value: 'pink', labelKey: 'rose', color: '#ce769c' },
  { value: 'blue', labelKey: 'azure', color: '#417bac' },
  { value: 'ice', labelKey: 'iceBlue', color: '#8bcad4' },
  { value: 'moss', labelKey: 'moss', color: '#637943' },
  { value: 'lavender', labelKey: 'lavender', color: '#ae92ce' },
] as const;

export function avatarHairColorFor(value: unknown) {
  return AVATAR_HAIR_COLORS.find((option) => option.value === value) ?? AVATAR_HAIR_COLORS[0];
}

/** Skins of every kind, then scales and stranger colours. */
export const AVATAR_SKIN_COLORS = [
  { value: 'default', labelKey: 'avatarSpeciesDefault', color: undefined },
  { value: 'porcelain', labelKey: 'skinPorcelain', color: '#f4cdb3' },
  { value: 'fair', labelKey: 'skinFair', color: '#ecb68c' },
  { value: 'tan', labelKey: 'skinTan', color: '#d59a6b' },
  { value: 'amber', labelKey: 'skinAmber', color: '#b67a4d' },
  { value: 'brown', labelKey: 'skinBrown', color: '#925f40' },
  { value: 'ebony', labelKey: 'skinEbony', color: '#704736' },
  { value: 'moss', labelKey: 'moss', color: '#7fa65d' },
  { value: 'teal', labelKey: 'emerald', color: '#43937c' },
  { value: 'ocean', labelKey: 'azure', color: '#4c86bf' },
  { value: 'plum', labelKey: 'amethyst', color: '#8767b3' },
  { value: 'rose', labelKey: 'rose', color: '#d98599' },
  { value: 'crimson', labelKey: 'scarlet', color: '#bb443f' },
  { value: 'copper', labelKey: 'copperHair', color: '#b9683a' },
  { value: 'gold', labelKey: 'skinGold', color: '#d3a13a' },
  { value: 'silver', labelKey: 'silverHair', color: '#b9c3cf' },
  { value: 'charcoal', labelKey: 'slate', color: '#565c6b' },
  { value: 'white', labelKey: 'white', color: '#ece7de' },
] as const;

export function avatarSkinColorFor(value: unknown) {
  return AVATAR_SKIN_COLORS.find((option) => option.value === value) ?? AVATAR_SKIN_COLORS[0];
}

/** Species names (lower case, without accents) → sprite. */
const RACE_ALIASES: Record<string, string> = {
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

const isRace = (value: unknown) => RACES.some((race) => race.value === value);

const plain = (value: unknown) => String(value ?? '')
  .trim()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('fr');

const speciesKey = (species: unknown) => plain(species).replace(/^demi[- ]/, 'demi-');

export function avatarRaceSelection(value: unknown) {
  if (value === 'half-elf') return 'elf';
  if (value === 'half-orc') return 'orc';
  return RACES.find((race) => race.value === value)?.value ?? 'auto';
}

function avatarRaceFor(data: SheetData) {
  const selection = avatarRaceSelection(data.avatar_race);
  if (selection !== 'auto') return selection;
  const speciesRace = RACE_ALIASES[speciesKey(data.espece)];
  return isRace(speciesRace) ? speciesRace : 'human';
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
export function avatarSceneFor(data: SheetData): SceneName {
  if (isSceneName(data.avatar_scene)) return data.avatar_scene;
  for (const word of plain(data.classe).split(/[^a-z]+/)) {
    const home = word && CLASS_SCENES.find(([, names]) => names.some((name) => word.startsWith(name)));
    if (home) return home[0];
  }
  return 'road';
}

function healthOf(data: SheetData): Look['health'] {
  if (isDying(data)) return 'down';
  const { current, maximum } = readHitPoints(data);
  // Without its hit points filled in, a sheet says nothing about them.
  return maximum && fieldText(data.points_vie_actuel).trim() && current <= maximum / 2 ? 'hurt' : 'well';
}

/** Two names that every table has heard at least once. */
export function fameOf(name: unknown): Look['fame'] {
  const words = plain(name).split(/[^a-z]+/);
  if (words.includes('minsc')) return 'hamster';
  return words.includes('vecna') ? 'lostEye' : null;
}

const SPECIES_SHADES: Record<string, string> = { orc: '#34452e', dragonborn: '#6b2f26' };

/** Everything the portrait shows of a sheet: what the player chose, and how the character is doing. */
export function readLook(data: SheetData): Look {
  const race = RACES.find(({ value }) => value === avatarRaceFor(data)) ?? RACES[0];
  const skin = avatarSkinColorFor(data.avatar_skin_color).color;
  return {
    shape: race.value,
    skin: skin ?? race.skin,
    shade: skin ? shaded(skin) : SPECIES_SHADES[race.value] ?? '#713e43',
    hair: avatarHairColorFor(data.avatar_hair_color).color ?? race.hair,
    hairStyle: fieldText(data.avatar_hair_style),
    beardStyle: fieldText(data.avatar_beard_style),
    feminine: data.avatar_gender === 'female',
    hat: { style: fieldText(data.avatar_hat_style), color: CLOTHING_COLORS[clothingColorKey(data.avatar_hat_color, 'gold')].color },
    glasses: AVATAR_GLASSES.find(({ value }) => value === data.avatar_glasses)?.value ?? 'none',
    shirt: { style: fieldText(data.avatar_shirt_style) || 'tunic', color: CLOTHING_COLORS[clothingColorKey(data.avatar_shirt_color, 'teal')].color },
    trousers: { style: fieldText(data.avatar_trousers_style) || 'straight', color: CLOTHING_COLORS[clothingColorKey(data.avatar_trousers_color, 'plum')].trousers },
    weapon: fieldText(data.avatar_weapon),
    scene: avatarSceneFor(data),
    metal: metalOf(characterLevel(data)),
    health: healthOf(data),
    inspired: hasInspiration(data),
    focused: Boolean(concentrationSpell(data)),
    conditions: activeConditions(data).map(({ value }) => value),
    deathSaves: { successes: deathSaveMarks(data, DEATH_SAVE_SUCCESS), failures: deathSaveMarks(data, DEATH_SAVE_FAILURE) },
    fame: getPreferences().plainSheet ? null : fameOf(data.nom_personnage),
  };
}

/** The colours of the model, before the player chooses others. */
export const modelColors = (data: SheetData) => {
  const { skin, hair } = readLook({ avatar_race: data.avatar_race, espece: data.espece });
  return { skin, hair };
};

export const avatarRaceName = (data: SheetData) => (RACES.find(({ value }) => value === avatarRaceFor(data)) ?? RACES[0]).labelKey;
