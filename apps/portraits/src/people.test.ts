import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawGuest } from '@chroniques/portrait/crowd';
import {
  describe, foldersOf, numbered, readPeople, readSomebody, settle, type Somebody,
} from './people';

const guard = (more: Partial<Somebody> = {}): Somebody => ({ ...settle(drawGuest({ trade: 'guard', isFeminine: false, language: 'fr' })), ...more });

test('somebody is read as they were stored', () => {
  const one = guard({ folder: 'Le port', token: { ring: 'foe', number: 3, state: 'hurt' } });
  assert.deepEqual(readSomebody(JSON.parse(JSON.stringify(one))), one);
});

test('a damaged store gives what can be saved of it, and nothing else', () => {
  const one = guard();
  assert.deepEqual(readSomebody({
    ...one, trade: 'pirate', folder: 7, token: { ring: 'gold', number: 4000, state: 'constructor' }, fields: { ...one.fields, points_vie_max: '12', avatar_mood: 3 },
  }), {
    ...one, trade: null, folder: '', token: { ring: 'metal', number: 99, state: 'well' }, fields: Object.fromEntries(Object.entries(one.fields).filter(([field]) => field !== 'avatar_mood')),
  });
  assert.deepEqual([null, 'Brok', {}, { id: 'a' }, { id: '', fields: one.fields }, { id: 'a', fields: { nom_personnage: 'Brok' } }].map(readSomebody), Array(6).fill(null));
  assert.deepEqual(readPeople([one, null, one, 'x']), [one]);
  assert.deepEqual(readPeople({ 0: one }), []);
});

test('namesakes get a number each, and keep the one they have', () => {
  const people = [guard(), guard({ token: { ring: 'foe', number: 1, state: 'well' } }), guard(), guard({ fields: { ...guard().fields, nom_personnage: 'Brok' } })];
  assert.deepEqual(numbered(people).map(({ token }) => token.number), [2, 1, 3, 0]);
  assert.deepEqual(numbered([people[0]]).map(({ token }) => token.number), [0]);
  // « Bandit 1 » and « Bandite 1 » in the same fight would be one too many.
  const bandits = [true, false, true].map((isFeminine) => settle(drawGuest({ trade: 'bandit', isFeminine, language: 'fr' })));
  assert.deepEqual(numbered(bandits).map(({ token }) => token.number), [1, 2, 3]);
});

test('folders come in order, after those who are in none', () => {
  const people = ['Port 10', '', 'Port 2', 'Port 10'].map((folder) => guard({ folder }));
  assert.deepEqual(foldersOf(people, 'fr').map(({ name, people: inside }) => [name, inside.length]), [['', 1], ['Port 2', 1], ['Port 10', 2]]);
});

test('somebody without a name goes by their trade, said once', () => {
  const one = guard();
  assert.equal(describe(one), `Garde, ${one.fields.espece}`);
  assert.equal(describe({ ...one, fields: { ...one.fields, nom_personnage: 'Brok' } }), `Brok, Garde, ${one.fields.espece}`);
});
