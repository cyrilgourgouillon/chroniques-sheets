import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EVENT_KEEPSAKES, WORD_KEEPSAKES } from '../model/keepsakes';
import { IVY_KEEPSAKE_ICON, KEEPSAKE_ICONS } from './keepsakeIcons';

test('each secret has a drawing of its own, all of the same size', () => {
  const drawings = [...WORD_KEEPSAKES, ...EVENT_KEEPSAKES].map((keepsake) => KEEPSAKE_ICONS[keepsake]);
  drawings.push(IVY_KEEPSAKE_ICON);
  drawings.forEach(({ width, height }) => assert.deepEqual([width, height], [16, 16]));
  assert.equal(new Set(drawings.map(({ pixels }) => String(pixels))).size, drawings.length);
});
