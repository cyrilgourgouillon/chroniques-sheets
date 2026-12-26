import assert from 'node:assert/strict';
import { test } from 'node:test';
import { slipOut } from './slipOut';

const TABLE = { width: 12, height: 24 };
/** A result at the foot of a phone. */
const COVER = {
  left: -4, right: 4, low: -11, high: -4,
};
const isClear = ({ x, y }: { x: number; y: number }) => x < COVER.left - 1 || x > COVER.right + 1 || y > COVER.high + 1;

test('the dice that the result would hide slip out, each to a place of its own', () => {
  const dice = [{ x: 0, y: -5 }, { x: 1, y: -9 }, { x: -2, y: -6 }, { x: 0, y: -2.5 }, { x: 3, y: 8 }];
  const clear = slipOut(dice, COVER, TABLE);
  clear.forEach((die, index) => {
    assert.ok(isClear(die), `die ${index} is still under the result`);
    assert.ok(Math.abs(die.x) <= 5 && Math.abs(die.y) <= 11, `die ${index} has left the table`);
    clear.slice(index + 1).forEach((other) => assert.ok(Math.hypot(die.x - other.x, die.y - other.y) >= 2.1, `die ${index} lies on another`));
  });
  // Nothing moves without a reason.
  assert.deepEqual(clear.slice(3), dice.slice(3));
});

test('a die that finds no place stays where it is', () => {
  const dice = [{ x: 0, y: 0 }];
  assert.deepEqual(slipOut(dice, {
    left: -6, right: 6, low: -12, high: 12,
  }, TABLE), dice);
});
