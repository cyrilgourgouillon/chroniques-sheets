import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DICE_SETS } from '../model/diceSets';
import { EMBLEMS, PIXEL_EMBLEM } from './emblems';

test('each dice set has an emblem of its own for the highest side of its d20, but for the two that wear the star of the app', () => {
  const paths = DICE_SETS.map(({ id }) => EMBLEMS[id].path || PIXEL_EMBLEM.join());
  assert.ok(paths.every((path) => path.length > 20));
  assert.equal(EMBLEMS.eclipse.path, EMBLEMS.gems.path);
  assert.equal(new Set(paths).size, DICE_SETS.length - 1);
});
