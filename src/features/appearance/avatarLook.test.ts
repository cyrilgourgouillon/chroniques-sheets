import assert from 'node:assert/strict';
import { test } from 'node:test';
import { avatarSceneFor, readLook } from './avatarLook';

test('the scene follows the class, in French or in English, until the player chooses one', () => {
  assert.deepEqual(
    ['Magicienne', 'Rôdeur', 'Fighter 3 / Wizard 2', 'Barde', 'Moine', 'Clerc', ''].map((classe) => avatarSceneFor({ classe })),
    ['tower', 'forest', 'forge', 'tavern', 'steppe', 'road', 'road'],
  );
  assert.equal(avatarSceneFor({ classe: 'Barde', avatar_scene: 'forge' }), 'forge');
  assert.equal(avatarSceneFor({ classe: 'Barde', avatar_scene: 'auto' }), 'tavern');
  assert.equal(avatarSceneFor({ classe: 'Barde', avatar_scene: 'constructor' }), 'tavern');
});

test('the portrait shows how the character is doing', () => {
  const health = (current?: string, maximum = '20') => readLook({ points_vie_actuel: current, points_vie_max: maximum }).health;
  assert.deepEqual([health('20'), health('11'), health('10'), health('1'), health('0')], ['well', 'well', 'hurt', 'hurt', 'down']);
  assert.equal(health(undefined), 'well');
  assert.equal(health('3', ''), 'well');
  assert.equal(readLook({ inspiration: 'true' }).inspired, true);
});

test('a dragonborn has a head of its own, and keeps the colour of its scales', () => {
  assert.equal(readLook({ espece: 'Drakéide' }).shape, 'dragonborn');
  assert.equal(readLook({ espece: 'Drakéide', avatar_race: 'tiefling' }).shape, 'tiefling');
  const plain = readLook({ espece: 'Dragonborn' });
  const red = readLook({ espece: 'Dragonborn', avatar_skin_color: 'crimson' });
  assert.notEqual(red.skin, plain.skin);
  assert.notEqual(red.shade, plain.shade);
  assert.deepEqual(readLook({ espece: 'Dragonborn', avatar_skin_color: 'constructor' }), plain);
});

test('the frame changes with each tier of play', () => {
  const metals = ['1', '4', '5', '10', '11', '16', '17', '20', 'beaucoup'].map((niveau) => readLook({ niveau }).metal);
  assert.deepEqual(metals, ['bronze', 'bronze', 'silver', 'silver', 'gold', 'gold', 'legend', 'legend', 'bronze']);
});
