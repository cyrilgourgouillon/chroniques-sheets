import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readCode, readTaps } from './secret';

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
