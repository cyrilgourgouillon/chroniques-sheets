import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PixelGrid } from '@chroniques/dice-3d/pixels';
import { readLook } from '../avatarLook';
import { STRAY } from './cat';
import {
  AT_PEACE, FIRST_DAWN, HILL, setUpGrave, skyAt,
} from './grave';

const difference = (one: PixelGrid, other: PixelGrid) => one.pixels.filter((pixel, index) => String(pixel) !== String(other.pixels[index])).length;

test('the sky starts at night, turns to day by way of a golden hour, and goes round', () => {
  assert.deepEqual(skyAt(0), { day: 0, gold: 0 });
  assert.equal(skyAt(FIRST_DAWN).day, 0);
  assert.equal(skyAt(AT_PEACE).day, 1);
  assert.ok(skyAt(FIRST_DAWN + 20).gold > 0.99);
  const days = Array.from({ length: 900 }, (_, tick) => skyAt(tick).day);
  // It never jumps, and the night comes back.
  assert.ok(days.every((day, tick) => !tick || Math.abs(day - days[tick - 1]) < 0.05));
  assert.ok(days.slice(AT_PEACE).includes(0));
});

test('the hill lies on the sky of the page, whatever the character leaves behind', () => {
  for (const [hat, weapon] of [['', ''], ['wizard', 'staff'], ['hood', 'bow'], ['helmet', 'sword_shield'], ['crown', 'axe'], ['cap', 'sword_two']]) {
    const grave = setUpGrave(readLook({ avatar_hat_style: hat, avatar_weapon: weapon }));
    for (const tick of [0, 20, 60, FIRST_DAWN + 10, AT_PEACE, 280, 900]) {
      const picture = grave({ tick, cat: STRAY });
      assert.deepEqual([picture.width, picture.height], [HILL.width, HILL.height]);
      // Nothing in the corners, and not a hole in the ground.
      assert.ok([[0, 0], [HILL.width - 1, 0], [0, HILL.height - 1], [HILL.width - 1, HILL.height - 1]].every(([x, y]) => !picture.at(x, y)), `${hat} ${tick}`);
      assert.ok(Array.from({ length: 100 }, (_, index) => picture.at(14 + index, 66)).every(Boolean), `${weapon} ${tick}`);
    }
  }
});

test('the stone, the hat and the weapon come out of the dark, then the cat joins them', () => {
  const at = (tick: number, data = {}, cat: typeof STRAY | null = null) => setUpGrave(readLook(data))({ tick, cat });
  assert.ok(difference(at(10), at(35)) > 700);
  assert.ok(difference(at(60, { avatar_hat_style: 'wizard' }), at(60)) > 40);
  assert.ok(difference(at(60, { avatar_weapon: 'sword_one' }), at(60)) > 40);
  assert.equal(difference(at(20, {}, STRAY), at(20)), 0);
  assert.ok(difference(at(75, {}, STRAY), at(75)) > 120);
});
