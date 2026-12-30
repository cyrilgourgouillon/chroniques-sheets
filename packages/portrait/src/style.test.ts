import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { drawGuest } from './crowd';
import { ADDED_FIELDS, AVATAR_KEYS, portraitFile } from './format';
import { drawPerson } from './person';
import { readStyle, styleFile, withStyle } from './style';

/** A character of Sheets, with a look of their own and everything else that a sheet holds. */
const KAELA = {
  nom_personnage: 'Kaela', classe: 'Guerrière', niveau: '5', espece: 'Elfe', notes: 'Un secret.', points_vie_actuel: '20', avatar_hat_style: 'crown', avatar_glasses: 'patch', avatar_over: 'scarf',
};
const pixels = (fields: object) => JSON.stringify(drawPerson({ ...fields, niveau: '1' }).pixels);

test('a style goes from one application to the other as it is drawn', () => {
  for (let turn = 0; turn < 40; turn += 1) {
    const { fields } = drawGuest({ language: 'fr' });
    const style = readStyle(`Voilà : ${JSON.stringify(styleFile(fields))}`);
    assert.ok(style);
    assert.equal(pixels(withStyle(KAELA, style)), pixels(fields));
  }
});

test('it changes the clothes and the face, and nothing of who they are', () => {
  const style = readStyle(JSON.stringify(portraitFile({
    nom_personnage: 'Brok', classe: 'Barde', niveau: '9', espece: 'Nain', avatar_weapon: 'mug', avatar_mood: 'smile',
  })));
  assert.ok(style);
  assert.ok(Object.keys(style).every((field) => field in AVATAR_KEYS || ADDED_FIELDS.some((added) => added === field)));
  const {
    nom_personnage: name, classe, niveau, espece, notes, points_vie_actuel: points, ...look
  } = withStyle<Record<string, string>>(KAELA, style);
  assert.deepEqual([name, classe, niveau, espece, notes, points], ['Kaela', 'Guerrière', '5', 'Elfe', 'Un secret.', '20']);
  // Brok left his beard to his species and his place to his class. The crown, the patch and the scarf of Kaela are gone.
  assert.deepEqual(look, {
    avatar_gender: 'male', avatar_race: 'dwarf', avatar_hair_style: 'short', avatar_beard_style: 'full', avatar_scene: 'tavern', avatar_weapon: 'mug', avatar_mood: 'smile',
  });
});

test('a style names nobody, and a whole sheet gives only its look', () => {
  const { fields } = drawGuest({ language: 'fr' });
  assert.deepEqual(styleFile({ ...fields, nom_personnage: 'Maude' }).character.identity, {});
  const style = readStyle(readFileSync('docs/exemple-personnage.json', 'utf8'));
  assert.equal(style?.avatar_second_item, 'mug');
  assert.ok(!('nom_personnage' in (style ?? {})));
});

test('what tells no look changes nothing', () => {
  for (const text of ['', 'Salut !', '{', '[]', '{"a":1}', '{"nom_personnage":"Brok"}', '{"niveau":"5"}']) assert.equal(readStyle(text), null, text);
});
