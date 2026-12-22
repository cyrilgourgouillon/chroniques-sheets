import assert from 'node:assert/strict';
import test from 'node:test';
import { commandOfKey, SHORTCUT_GROUPS } from './shortcuts';

test('finds the command of a single key, whatever its case', () => {
  assert.equal(commandOfKey('d', false), 'dice');
  assert.equal(commandOfKey('R', true), 'toggle-combat');
  assert.equal(commandOfKey('/', true), 'palette');
  assert.equal(commandOfKey('?', false), 'shortcuts');
  assert.equal(commandOfKey('k', false), undefined);
});

test('keeps the shortcuts of the sheet out of the combat summary', () => {
  assert.equal(commandOfKey('b', false), 'layout');
  assert.equal(commandOfKey('b', true), undefined);
});

test('never gives one key to two commands', () => {
  const [everywhere, sheet, combat] = SHORTCUT_GROUPS;
  const keys = (groups: typeof SHORTCUT_GROUPS) => groups.flatMap(({ shortcuts }) => shortcuts.map((shortcut) => shortcut.keys.join('+')));
  [[everywhere, sheet], [everywhere, combat]].map(keys).forEach((used) => assert.equal(new Set(used).size, used.length));
});
