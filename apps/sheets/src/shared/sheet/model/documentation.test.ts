import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  ADDED_FIELDS, AVATAR_KEYS, BEARDS, BOTTOMS, CLOTHES, GAZES, HAIRSTYLES, HATS, MOODS, OBJECTS, OVERS, PLACES, RACES, TOPS,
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
