import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keyOfTouch, readCode, readTaps } from './secret';

const [UP, DOWN, LEFT, RIGHT] = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const ARROWS = [UP, UP, DOWN, DOWN, LEFT, RIGHT, LEFT, RIGHT];

/** What each key gives: `committed` once the letters belong to the code. */
function type(...typed: string[]) {
  let keys: readonly string[] = [];
  return typed.map((key) => {
    const read = readCode(keys, key);
    keys = read.keys;
    if (read.isComplete) return 'complete';
    return read.isCommitted ? 'committed' : '';
  });
}

test('the old code opens, even after a false start', () => {
  assert.equal(type(...ARROWS, 'b', 'a').at(-1), 'complete');
  assert.equal(type(UP, ...ARROWS, 'B', 'A').at(-1), 'complete');
  assert.equal(type(...ARROWS, UP, ...ARROWS, 'b', 'a').at(-1), 'complete');
});

test('the letters stay shortcuts of the page until the arrows are right', () => {
  assert.deepEqual(type('b', 'a'), ['', '']);
  assert.deepEqual(type(...ARROWS.slice(1), 'b', 'a').slice(-2), ['', '']);
  assert.deepEqual(type(...ARROWS, 'b').slice(-2), ['', 'committed']);
  assert.deepEqual(type(...ARROWS, 'a', 'b').slice(-2), ['', '']);
});

test('a finger draws the same code, and taps for its letters', () => {
  let keys: readonly string[] = [];
  const touches = [[0, -90], [6, -40], [0, 90], [-9, 200], [-60, 4], [60, 4], [-60, -20], [140, 30], [0, 0], [3, -2]];
  const read = touches.map(([across, down]) => {
    const key = keyOfTouch(across, down, keys.at(-1));
    assert.ok(key);
    const code = readCode(keys, key);
    keys = code.keys;
    return code.isComplete;
  });
  assert.deepEqual(read.map((isComplete, index) => isComplete && index).filter(Boolean), [9]);
  // Neither a tap nor a line.
  assert.equal(keyOfTouch(20, 10, undefined), null);
});

test('twenty taps open, only when they follow each other', () => {
  const tap = (every: number, count: number) => {
    let taps: readonly number[] = [];
    return Array.from({ length: count }, (_, index) => {
      const read = readTaps(taps, index * every);
      taps = read.taps;
      return read.isComplete;
    });
  };
  assert.deepEqual(tap(200, 20).map((isComplete, index) => isComplete && index + 1).filter(Boolean), [20]);
  assert.ok(!tap(200, 19).includes(true));
  assert.ok(!tap(2000, 60).includes(true));
  // It takes twenty more to knock again.
  assert.equal(tap(200, 39).filter(Boolean).length, 1);
});
