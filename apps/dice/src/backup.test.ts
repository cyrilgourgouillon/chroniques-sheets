import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readBackup, restore, writeBackup } from './backup';
import { MOST_FAVORITES, type Favorite } from './storage';

const sword: Favorite = {
  id: 1, text: 'd20 + 7', mode: 'normal', label: 'Épée longue',
};
const fire: Favorite = {
  id: 2, text: '8d6', mode: 'normal', label: '',
};

test('the favourites come back from their file as they were', () => {
  assert.deepEqual(readBackup(writeBackup([sword, fire], new Date(0))), [sword, fire]);
  for (const text of ['', '{', 'null', '[]', '{"application":"chroniques-portraits","favorites":[]}', '{"application":"chroniques-dice"}']) assert.equal(readBackup(text), null, text);
  // Anyone can edit a file: what cannot be rolled is left out.
  assert.deepEqual(readBackup(JSON.stringify({ application: 'chroniques-dice', favorites: [fire, { ...sword, text: 'nonsense' }, 7] })), [fire]);
});

test('only those that are missing are added, and nothing is replaced', () => {
  const renamed = {
    ...sword, id: 9, text: 'd20+7', label: 'Vieille épée',
  };
  assert.deepEqual(restore([renamed], [sword, fire]), { favorites: [renamed, fire], added: 1 });
  // Each of them keeps a number of its own.
  const other = { ...fire, id: 1, text: '2d6' };
  assert.deepEqual(restore([sword], [other]).favorites.map(({ id }) => id), [1, 2]);
  const full = Array.from({ length: MOST_FAVORITES }, (_, index): Favorite => ({ ...sword, id: index + 1, text: `d20 + ${index}` }));
  assert.equal(restore(full, [fire]).added, 0);
});
