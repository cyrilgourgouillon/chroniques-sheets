import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Roll } from '@chroniques/dice-core';
import { isJailed } from './jail';

const thrown = (...dice: [value: number, sides: number, dropped?: boolean][]) => ({ dice: dice.map(([value, sides, dropped = false]) => ({ value, sides, dropped })) }) as Roll;
const DISGRACE = thrown([1, 20]);

test('a d20 goes to jail after two natural 1s in a row, and leaves with the next roll', () => {
  assert.equal(isJailed([]), false);
  assert.equal(isJailed([DISGRACE]), false);
  assert.equal(isJailed([DISGRACE, DISGRACE]), true);
  assert.equal(isJailed([thrown([12, 20]), DISGRACE, DISGRACE]), false);
});

test('a 1 on another die, or one that an advantage took away, is no crime', () => {
  assert.equal(isJailed([DISGRACE, thrown([1, 4])]), false);
  assert.equal(isJailed([DISGRACE, thrown([1, 20, true], [15, 20])]), false);
  assert.equal(isJailed([thrown([1, 20], [1, 20, true]), DISGRACE]), true);
});
