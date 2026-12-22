import assert from 'node:assert/strict';
import test from 'node:test';
import { attunementLimit } from './attunement';

test('three items at most, and more for an experienced artificer', () => {
  assert.equal(attunementLimit({ classe: 'Magicien', niveau: '20' }), 3);
  assert.deepEqual(['9', '10', '14', '18'].map((niveau) => attunementLimit({ classe: 'Artificière', niveau })), [3, 4, 5, 6]);
});
