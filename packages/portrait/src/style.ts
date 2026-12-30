import { settledLook, type Fields } from './appearance';
import {
  ADDED_FIELDS, AVATAR_KEYS, portraitFile, readPasted,
} from './format';

/** How somebody looks, and not who they are: neither their name, nor their class, nor their level. */
const LOOK_FIELDS: readonly string[] = [...Object.keys(AVATAR_KEYS), ...ADDED_FIELDS];
const ofTheLook = (fields: Fields) => Object.fromEntries(Object.entries(fields).filter(([field]) => LOOK_FIELDS.includes(field)));

/** A small sheet with a look and nobody in it, for a character who has a name already. */
export const styleFile = (fields: Fields) => portraitFile(ofTheLook(fields));

/** The look in what was pasted: a style, a portrait or a whole sheet. Null when it tells none. */
export function readStyle(text: string): Record<string, string> | null {
  const fields = readPasted(text);
  if (!fields || !(fields.espece || LOOK_FIELDS.some((field) => field in fields))) return null;
  return ofTheLook({ ...fields, ...settledLook(fields) }) as Record<string, string>;
}

/** The same character, dressed otherwise. Nothing is left of the former look, not even what the new one does not tell. */
export const withStyle = <Sheet extends Fields>(sheet: Sheet, style: Readonly<Record<string, string>>): Sheet => ({
  ...Object.fromEntries(Object.entries(sheet).filter(([field]) => !LOOK_FIELDS.includes(field))), ...style,
}) as unknown as Sheet;
