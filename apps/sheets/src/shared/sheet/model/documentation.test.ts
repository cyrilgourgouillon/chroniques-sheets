import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  ADDED_FIELDS, AVATAR_KEYS, BEARDS, BOTTOMS, CLOTHES, GAZES, GENDERS, HAIR_COLORS, HAIRSTYLES, HATS, MOODS, OBJECT_COLORS, OBJECTS, OVERS, PLACES, RACES, SECOND_OBJECTS, SKIN_COLORS, TOPS, type Answer,
} from '@chroniques/portrait';
import { nameOf, readCompanions } from '../companions';
import { COMPANIONS } from '../sheetLists';
import { parseSheet, serializeSheet } from './sheetSerializer';

const GUIDE = 'docs/structure-json-personnage.md';
const examplesOf = (file: string) => [...readFileSync(file, 'utf8').matchAll(/```json\r?\n([\s\S]*?)```/g)].map(([, json]) => json);

test('every example of the documentation is valid, and nothing in it is lost', () => {
  for (const file of [GUIDE, 'docs/donnees.md']) {
    const sheets = examplesOf(file).filter((json) => json.includes('"characterName"'));
    assert.ok(sheets.length > 0, file);
    for (const json of sheets) {
      const sheet = parseSheet(json, { validateFields: true });
      assert.ok(nameOf(sheet), json.slice(0, 80));
      const unknown = Object.keys(JSON.parse(serializeSheet(sheet)).other ?? {}).filter((key) => !ADDED_FIELDS.some((field) => field === key));
      assert.deepEqual(unknown, [], `${nameOf(sheet)} holds a key that the format does not know`);
    }
  }
});

test('the companions are documented, key by key, with an example that is read', () => {
  const guide = readFileSync(GUIDE, 'utf8');
  const section = guide.slice(guide.indexOf('### Compagnons de table'), guide.indexOf('### Quêtes'));
  for (const column of COMPANIONS.fields) assert.ok(section.includes(`\`${column}\``), column);
  const fragment = examplesOf(GUIDE).find((json) => json.trimStart().startsWith('{\n  "companions"') || json.includes('Grolda'));
  assert.ok(fragment);
  // It goes at the root of a sheet, as the guide says.
  const companions = readCompanions(parseSheet(JSON.stringify({ character: { identity: { characterName: 'Iris' } }, ...JSON.parse(fragment) }), { validateFields: true }));
  assert.deepEqual(companions.map(nameOf), ['Grolda Pied-de-Fer', 'Thalion']);
  assert.equal(companions[0].avatar_hair_style, 'braids');
});

test('every answer of the workshop is documented, with its code', () => {
  const guide = readFileSync(GUIDE, 'utf8');
  const section = guide.slice(guide.indexOf('### Configurer l’avatar'), guide.indexOf('## Niveau et vitalité'));
  const codes = [RACES, MOODS, HAIRSTYLES, BEARDS, TOPS, OVERS, BOTTOMS, HATS, GAZES, OBJECTS, PLACES, CLOTHES].flatMap((answers) => answers.map(({ value }) => value));
  assert.deepEqual([...codes, ...Object.values(AVATAR_KEYS), ...ADDED_FIELDS].filter((code) => !section.includes(`\`${code}\``)), []);
});

/** What each field of a portrait may say. Nothing else is drawn: a wrong code leaves the usual look, and no error. */
const CODES: Record<string, readonly Answer[]> = {
  avatar_gender: GENDERS,
  avatar_race: RACES,
  avatar_skin_color: SKIN_COLORS,
  avatar_hair_style: HAIRSTYLES,
  avatar_beard_style: BEARDS,
  avatar_hair_color: HAIR_COLORS,
  avatar_shirt_color: CLOTHES,
  avatar_shirt_style: TOPS,
  avatar_trousers_color: CLOTHES,
  avatar_trousers_style: BOTTOMS,
  avatar_weapon: OBJECTS,
  avatar_hat_color: CLOTHES,
  avatar_hat_style: HATS,
  avatar_glasses: GAZES,
  avatar_scene: PLACES,
  avatar_mood: MOODS,
  avatar_over: OVERS,
  avatar_over_color: CLOTHES,
  avatar_weapon_color: OBJECT_COLORS,
  avatar_second_item: SECOND_OBJECTS,
  avatar_second_item_color: OBJECT_COLORS,
};
/** Said when nothing is chosen. */
const UNSET = ['default', 'auto', 'none'];

test('every portrait given as an example only uses codes that are drawn, and one of them uses them all', () => {
  assert.deepEqual(Object.keys(CODES).sort(), [...Object.keys(AVATAR_KEYS), ...ADDED_FIELDS].sort());
  const files = ['docs/exemple-personnage.json', 'docs/exemple-personnage.en.json'].map((file) => readFileSync(file, 'utf8'));
  const sheets = [...files, ...examplesOf(GUIDE).filter((json) => json.includes('"avatar"') || json.includes('"companions"'))].flatMap((json) => {
    const { character = { identity: { characterName: 'Iris' } }, ...rest } = JSON.parse(json);
    const sheet = parseSheet(JSON.stringify({ character, ...rest }));
    return [sheet, ...readCompanions(sheet)];
  });
  assert.ok(sheets.length > 10);
  for (const sheet of sheets) {
    const wrong = Object.entries(CODES).filter(([field, answers]) => sheet[field] && !UNSET.includes(String(sheet[field])) && !answers.some(({ value }) => value === sheet[field]));
    assert.deepEqual(wrong.map(([field]) => `${field}: ${String(sheet[field])}`), [], nameOf(sheet));
  }
  assert.ok(sheets.some((sheet) => ADDED_FIELDS.every((field) => sheet[field] && !UNSET.includes(String(sheet[field])))));
});
