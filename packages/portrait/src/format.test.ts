import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ADDED_FIELDS, AVATAR_KEYS, portraitFile, PORTRAIT_FIELDS, readPortrait,
} from './format';

const EVERYTHING = Object.fromEntries(PORTRAIT_FIELDS.map((field) => [field, `${field}!`]));

test('a portrait is read as it was written', () => {
  assert.deepEqual(readPortrait(JSON.parse(JSON.stringify(portraitFile(EVERYTHING)))), EVERYTHING);
});

test('the fields that an older version would drop are written where it keeps everything', () => {
  const file = JSON.parse(JSON.stringify(portraitFile(EVERYTHING)));
  assert.deepEqual(Object.keys(file.other), [...ADDED_FIELDS]);
  const { avatar } = file.character.appearance;
  assert.deepEqual(Object.keys(avatar).sort(), Object.values(AVATAR_KEYS).sort());
});

test('only the portrait of a sheet is read, and its flat form too', () => {
  const sheet = {
    character: { identity: { characterName: 'Brok', class: 'Guerrier' }, background: { bond: 'Son frère' } }, life: { level: 5, hitPoints: { current: '3' } }, other: { avatar_mood: 'sulk', secret: 'x' }, notes: { notes: 'à moi' },
  };
  assert.deepEqual(readPortrait(sheet), {
    avatar_mood: 'sulk', niveau: '5', nom_personnage: 'Brok', classe: 'Guerrier',
  });
  const flat = { nom_personnage: 'Isolde', avatar_race: 'elf', points_vie_actuel: '12' };
  for (const former of [flat, { metadata: {}, data: flat }, { metadata: {}, character: flat, lists: {} }]) assert.deepEqual(readPortrait(former), { nom_personnage: 'Isolde', avatar_race: 'elf' });
});

test('what is not a sheet holds no portrait', () => {
  for (const file of [null, 7, 'Brok', [], {}, { character: 'Brok' }, { life: { level: '3' } }, { character: { appearance: { avatar: [] } } }]) assert.equal(readPortrait(file), null);
  assert.deepEqual(portraitFile({}), { character: { identity: {} } });
});
