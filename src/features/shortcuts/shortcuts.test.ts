import assert from 'node:assert/strict';
import test from 'node:test';
import { commandOfKey, GROUPS_WITHOUT_SINGLE_KEYS, SHORTCUT_GROUPS } from './shortcuts';

test('finds the command of a single key, whatever its case', () => {
  assert.equal(commandOfKey('d'), 'dice');
  assert.equal(commandOfKey('B'), 'layout');
  assert.equal(commandOfKey('/'), 'palette');
  assert.equal(commandOfKey('?'), 'shortcuts');
  assert.equal(commandOfKey('k'), undefined);
  // This one belongs to the page itself.
  assert.equal(commandOfKey('v'), undefined);
});

test('without the single keys, only shows what still works', () => {
  assert.deepEqual(GROUPS_WITHOUT_SINGLE_KEYS.map(({ id, shortcuts }) => [id, shortcuts.map(({ actionKey, or }) => (or ? 'two ways' : actionKey))]), [
    ['tools', ['openPaletteShortcut', 'undoShortcut', 'redoShortcut', 'closeTool']],
    ['palette', ['browseShortcut', 'otherActionsShortcut', 'runShortcut', 'runAndStayShortcut']],
  ]);
});

test('never gives one key to two commands', () => {
  const used = SHORTCUT_GROUPS.filter(({ id }) => id !== 'palette').flatMap(({ shortcuts }) => shortcuts.map(({ keys }) => keys.join('+')));
  assert.equal(new Set(used).size, used.length);
});
