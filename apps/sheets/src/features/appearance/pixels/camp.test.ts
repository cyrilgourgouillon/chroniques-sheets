import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PixelGrid } from '@chroniques/common/pixels';
import { RACES } from '@chroniques/portrait';
import { readLook } from '../avatarLook';
import { drawNap, POKES, setUpCamp } from './camp';
import { CURLS_UP, STRAY } from './cat';

const difference = (one: PixelGrid, other: PixelGrid) => one.pixels.filter((pixel, index) => String(pixel) !== String(other.pixels[index])).length;

test('every species sleeps by the fire, without a hole in the night', () => {
  for (const { value } of RACES) {
    const camp = setUpCamp(readLook({ avatar_race: value }));
    const picture = camp({ tick: 7, asleep: true });
    assert.deepEqual([picture.width, picture.height], [132, 64]);
    assert.ok(picture.pixels.every(Boolean), value);
    assert.ok(difference(camp({ tick: 0, asleep: false }), camp({ tick: 0, asleep: false, drowsy: true })) > 0, value);
  }
});

test('the fire dances from one picture to the next', () => {
  const camp = setUpCamp(readLook({}));
  assert.ok(difference(camp({ tick: 1, asleep: true }), camp({ tick: 2, asleep: true })) > 20);
});

test('the cat comes out of the woods, sits by the fire, then sleeps', () => {
  const camp = setUpCamp(readLook({}));
  /** The columns that the cat takes. */
  const columnsAt = (tick: number) => {
    const [without, withCat] = [camp({ tick, asleep: true }), camp({ tick, asleep: true, cat: 'fire' })];
    assert.ok(withCat.pixels.every(Boolean));
    const columns = withCat.pixels.flatMap((pixel, index) => (String(pixel) === String(without.pixels[index]) ? [] : index % withCat.width));
    return columns.length ? [Math.min(...columns), Math.max(...columns)] : null;
  };
  assert.equal(columnsAt(0), null);
  const [comes, sits, sleeps] = [columnsAt(8), columnsAt(CURLS_UP - 1), columnsAt(CURLS_UP)];
  assert.ok(comes && sits && sleeps);
  assert.ok(comes[0] > 110);
  // Between the blanket and the fire, it touches neither the face nor the flames.
  [sits, sleeps].forEach(([left, right]) => assert.ok(left > 60 && right < 88, `${left} ${right}`));
});

test('the sleeper fits in the frame of the portrait', () => {
  const nap = drawNap(readLook({ avatar_hat_style: 'wizard' }), 3);
  assert.deepEqual([nap.width, nap.height], [48, 56]);
  assert.equal(nap.pixels.filter((pixel) => !pixel).length, 24);
  assert.ok(difference(nap, drawNap(readLook({ avatar_hat_style: 'wizard' }), 3, STRAY)) > 60);
});

test('the fire answers when it is poked, and a marshmallow comes to who insists', () => {
  const camp = setUpCamp(readLook({}));
  const at = (pokes: number, sincePoke = Infinity) => camp({
    tick: 60, asleep: true, pokes, sincePoke,
  });
  assert.ok(difference(at(1, 3), at(1)) > 8);
  assert.equal(difference(at(POKES.offered - 1), at(0)), 0);
  assert.ok(difference(at(POKES.offered), at(0)) > 20);
  assert.ok(difference(at(POKES.burnt), at(POKES.golden)) > 6);
});

test('wherever the cat sleeps, it goes by the fire first, and jumps', () => {
  const camp = setUpCamp(readLook({}));
  const columnsOf = (cat: 'fire' | 'blanket' | 'head', tick: number) => {
    const [without, withCat] = [camp({ tick, asleep: true }), camp({ tick, asleep: true, cat })];
    const places = withCat.pixels.flatMap((pixel, index) => (String(pixel) === String(without.pixels[index]) ? [] : [[index % withCat.width, Math.floor(index / withCat.width)]]));
    return { left: Math.min(...places.map(([x]) => x)), top: Math.min(...places.map(([, y]) => y)) };
  };
  const [fire, blanket, head] = (['fire', 'blanket', 'head'] as const).map((bed) => columnsOf(bed, CURLS_UP));
  assert.ok(blanket.left < fire.left && head.left < blanket.left);
  assert.ok(head.top < blanket.top - 20, `${head.top} ${blanket.top}`);
  assert.deepEqual(columnsOf('head', 30), columnsOf('fire', 30));
});
