import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appearanceOf, sceneFor } from './appearance';

test('the scene follows the class, in French or in English, until the player chooses one', () => {
  assert.deepEqual(
    ['Magicienne', 'Rôdeur', 'Fighter 3 / Wizard 2', 'Barde', 'Moine', 'Clerc', ''].map((classe) => sceneFor({ classe })),
    ['tower', 'forest', 'forge', 'tavern', 'steppe', 'road', 'road'],
  );
  assert.equal(sceneFor({ classe: 'Barde', avatar_scene: 'forge' }), 'forge');
  assert.equal(sceneFor({ classe: 'Barde', avatar_scene: 'auto' }), 'tavern');
  assert.equal(sceneFor({ classe: 'Barde', avatar_scene: 'constructor' }), 'tavern');
});

test('a dragonborn has a head of its own, and keeps the colour of its scales', () => {
  assert.equal(appearanceOf({ espece: 'Drakéide' }).shape, 'dragonborn');
  assert.equal(appearanceOf({ espece: 'Drakéide', avatar_race: 'tiefling' }).shape, 'tiefling');
  const plain = appearanceOf({ espece: 'Dragonborn' });
  const red = appearanceOf({ espece: 'Dragonborn', avatar_skin_color: 'crimson' });
  assert.notEqual(red.skin, plain.skin);
  assert.notEqual(red.shade, plain.shade);
  assert.deepEqual(appearanceOf({ espece: 'Dragonborn', avatar_skin_color: 'constructor' }), plain);
});

test('what is not known here is not drawn, and is no reason to stop', () => {
  const strange = appearanceOf({
    avatar_mood: 'toString', avatar_glasses: 'visor', avatar_over_color: 'constructor', avatar_weapon_color: 7, avatar_second_item: { code: 'mug' }, avatar_shirt_color: 'plaid',
  });
  assert.deepEqual([strange.mood, strange.glasses, strange.over.color, strange.held.mainColor, strange.held.second], [undefined, 'none', undefined, undefined, '']);
  assert.equal(strange.shirt.color, appearanceOf({}).shirt.color);
});
