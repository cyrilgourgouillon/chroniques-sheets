import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FOUND_SETS } from './deeds';
import { KEEPSAKES } from './keepsakes';
import { DICE_PAGES, IVY_PAGE, MEMORY_PAGES } from './notebookPages';

test('every discoverable page describes its discovery and effect in both languages', () => {
  assert.deepEqual(Object.keys(MEMORY_PAGES).sort(), [...KEEPSAKES].sort());
  assert.deepEqual(Object.keys(DICE_PAGES).sort(), ['gems', ...FOUND_SETS].sort());
  for (const page of [...Object.values(MEMORY_PAGES), ...Object.values(DICE_PAGES), IVY_PAGE]) {
    for (const passage of [page.discovery, page.effect]) {
      assert.ok(passage.fr.trim().length > 30);
      assert.ok(passage.en.trim().length > 30);
      assert.notEqual(passage.fr, passage.en);
    }
  }
  assert.doesNotMatch(IVY_PAGE.discovery.fr + IVY_PAGE.effect.fr, /chat|miaou/i);
  assert.doesNotMatch(IVY_PAGE.discovery.en + IVY_PAGE.effect.en, /\bcat\b|meow/i);
});
