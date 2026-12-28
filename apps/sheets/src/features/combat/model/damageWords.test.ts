import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readDamage } from './damageWords';

test('the number of the hit point field is halved or doubled as in the search', () => {
  for (const [typed, amount] of [
    ['12', 12], ['+8', 8], ['12/2', 6], ['13 / 2', 6], ['12 moitié', 6], ['12 feu', 12], ['12 x2', 24], ['-7', 7], ['', 0], ['abc', 0], ['12 gobelins', 12],
  ] as const) assert.equal(readDamage(typed), amount, typed);
});
