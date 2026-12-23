import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EVENT_KEEPSAKES, WORD_KEEPSAKES } from '../model/keepsakes';
import { KEEPSAKE_ICONS } from './keepsakeIcons';

test('each secret has a drawing of its own, all of the same size', () => {
  const secrets = [...WORD_KEEPSAKES, ...EVENT_KEEPSAKES];
  secrets.forEach((keepsake) => assert.deepEqual([KEEPSAKE_ICONS[keepsake].width, KEEPSAKE_ICONS[keepsake].height], [16, 16], keepsake));
  assert.equal(new Set(secrets.map((keepsake) => String(KEEPSAKE_ICONS[keepsake].pixels))).size, secrets.length);
});
