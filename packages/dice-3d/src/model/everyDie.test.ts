import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DICE_SETS } from './diceSets';
import { everyDieOf } from './everyDie';

test('each set found has its d20 on the table, and there is always room for all of them', () => {
  const all = DICE_SETS.map(({ id }) => id);
  all.forEach((_, index) => {
    const sets = all.slice(0, index + 1);
    const dice = everyDieOf(sets);
    assert.deepEqual(dice.filter(({ sides }) => sides === 20).map(({ from }) => from), sets);
    assert.ok(dice.length <= 24, `${sets.length}: ${dice.length}`);
    // Nobody brings more than the others.
    assert.equal(dice.length % sets.length, 0);
  });
  assert.deepEqual([1, 2, 4, 8, 20].map((count) => everyDieOf(all.slice(0, count)).length), [6, 12, 24, 24, 20]);
});
