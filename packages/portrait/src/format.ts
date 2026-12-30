import { textOf, type Fields } from './appearance';

/** Where each field of a portrait is written, in `character.appearance.avatar`. */
export const AVATAR_KEYS = {
  avatar_gender: 'gender',
  avatar_race: 'race',
  avatar_skin_color: 'skinColor',
  avatar_hair_style: 'hairStyle',
  avatar_beard_style: 'beardStyle',
  avatar_hair_color: 'hairColor',
  avatar_shirt_color: 'shirtColor',
  avatar_shirt_style: 'shirtStyle',
  avatar_trousers_color: 'trousersColor',
  avatar_trousers_style: 'trousersStyle',
  avatar_weapon: 'weapon',
  avatar_hat_color: 'hatColor',
  avatar_hat_style: 'hatStyle',
  avatar_glasses: 'glasses',
  avatar_scene: 'scene',
} as const;

/**
 * The fields that came with 6.5.0. They are written in `other`: a version of Sheets that does not know them drops
 * whatever it does not know of `avatar` when it saves a sheet, and keeps all of `other`.
 */
export const ADDED_FIELDS = [
  'avatar_mood',
  'avatar_over',
  'avatar_over_color',
  'avatar_weapon_color',
  'avatar_second_item',
  'avatar_second_item_color',
] as const;

const IDENTITY_KEYS = { nom_personnage: 'characterName', classe: 'class', espece: 'species' } as const;
/** Everything that a portrait tells of somebody. */
export const PORTRAIT_FIELDS: readonly string[] = [...Object.keys(IDENTITY_KEYS), 'niveau', ...Object.keys(AVATAR_KEYS), ...ADDED_FIELDS];

/** Longer than any name or any code. */
const LONGEST = 60;

const picked = (fields: Fields, keys: Readonly<Record<string, string>>) => Object.fromEntries(Object.entries(keys).flatMap(([field, key]) => {
  const text = textOf(fields[field]).trim().slice(0, LONGEST);
  return text ? [[key, text]] : [];
}));
const same = (names: readonly string[]) => Object.fromEntries(names.map((name) => [name, name]));
const unlessEmpty = (key: string, value: object) => (Object.keys(value).length ? { [key]: value } : {});

/** A small sheet with nothing but who the character is. Any version of Sheets reads it. */
export const portraitFile = (fields: Fields) => ({
  character: {
    identity: picked(fields, IDENTITY_KEYS),
    ...unlessEmpty('appearance', unlessEmpty('avatar', picked(fields, AVATAR_KEYS))),
  },
  ...unlessEmpty('life', picked(fields, { niveau: 'level' })),
  ...unlessEmpty('other', picked(fields, same(ADDED_FIELDS))),
});

const recordOf = (value: unknown) => (value !== null && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Fields;

/** The portrait in a sheet, whole or not, in the format of today or in the flat ones of the first versions. Null when there is none. */
export function readPortrait(file: unknown): Record<string, string> | null {
  // The first exports had their fields in a box.
  const sheet = { ...recordOf(file), ...recordOf(recordOf(file).data) };
  const character = recordOf(sheet.character);
  const from = (source: Fields, keys: Readonly<Record<string, string>>) => picked(source, Object.fromEntries(Object.entries(keys).map(([field, key]) => [key, field])));
  const fields = {
    ...picked(sheet, same(PORTRAIT_FIELDS)),
    ...picked(character, same(PORTRAIT_FIELDS)),
    ...picked(recordOf(sheet.other), same(ADDED_FIELDS)),
    ...from(recordOf(sheet.life), { niveau: 'level' }),
    ...from(recordOf(character.identity), IDENTITY_KEYS),
    ...from(recordOf(recordOf(character.appearance).avatar), AVATAR_KEYS),
  };
  return Object.keys(fields).some((field) => field !== 'niveau') ? fields : null;
}

/** A chat adds its own marks around what is sent: only the sheet counts. */
const withoutWrapping = (text: string) => text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);

/** The portrait in a text that was pasted, or in the file of a sheet. Null when there is none. */
export function readPasted(text: string) {
  try {
    return readPortrait(JSON.parse(withoutWrapping(text)));
  } catch { return null; }
}
