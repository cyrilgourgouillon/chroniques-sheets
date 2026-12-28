import assert from 'node:assert/strict';
import test from 'node:test';
import { changeDie, prepare, readTray } from './tray';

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
