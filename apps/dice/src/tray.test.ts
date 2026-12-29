import assert from 'node:assert/strict';
import test from 'node:test';
import {
  biggestDie, changeDie, prepare, readTray, readSize, selection,
} from './tray';

test('changing the tray preserves modifiers and keeps valid groups', () => {
  const text = changeDie(readTray('4d6kh3-2'), 6, -1);
  assert.equal(text, '3d6kh3 − 2');
  assert.equal(prepare(text, 'normal')?.expression.modifier, -2);
  assert.equal(changeDie(readTray('d20'), 20, -1), '');
  assert.equal(changeDie(null, 100, 1), 'd100');
});

test('advantage only affects a single d20 and respects the dice limit', () => {
  assert.equal(prepare('d20+4', 'avantage')?.mode, 'avantage');
  assert.equal(prepare('2d20', 'avantage')?.mode, 'normal');
  assert.equal(prepare('39d6+d20', 'avantage'), null);
  assert.equal(prepare('2d6+{{dex}}', 'normal'), null);
  assert.equal(prepare('d0', 'normal'), null);
});

test('the preview includes the actual pool, even the dice to discard, and no decorative dice', () => {
  assert.deepEqual(selection('3d20 + d6 − 1', 'normal'), [20, 20, 20, 6]);
  assert.deepEqual(selection('4d6kh3', 'normal'), [6, 6, 6, 6]);
  assert.deepEqual(selection('d20+d4', 'desavantage'), [20, 20, 4]);
  assert.deepEqual(selection('d100', 'normal'), [100]);
  assert.deepEqual(selection('', 'normal'), []);
  assert.deepEqual(selection('41d6', 'normal'), []);
});

test('a roll has the colour of its largest die', () => {
  assert.deepEqual(['2d6 + d8', 'd20 + d4', 'd100', '3d7', ''].map(biggestDie), [8, 20, 10, 20, 20]);
});

test('the size uses the same scale as Sheets and handles old or invalid settings', () => {
  assert.equal(readSize(undefined), 100);
  assert.equal(readSize('bad'), 100);
  assert.equal(readSize(-1), 50);
  assert.equal(readSize(80), 80);
  assert.equal(readSize(500), 200);
});
