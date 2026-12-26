import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Vector3 } from 'three';
import { breakDish, DISH } from './ceramic';
import { channelsIn } from './grains';
import { seeds } from './pieces';

test('a dish breaks into pieces that fit together, as thick as each other, and light enough to be moved', () => {
  const {
    geometry, pieces, places, normals, seams,
  } = breakDish(seeds(21, DISH));
  assert.ok(pieces.length > 15 && places.length / 3 < 6000, `${pieces.length} pieces, ${places.length / 3} points`);
  assert.ok([...places, ...normals].every(Number.isFinite));
  // Each piece has its own points, one after the other, and nothing else moves them.
  pieces.forEach(({ from, to }, index) => assert.ok(from === (pieces[index - 1]?.to ?? 0) && to > from));
  assert.equal(pieces[pieces.length - 1].to, places.length / 3);

  // What is seen from above covers all of the dish, once.
  const [order, part] = [geometry.getIndex()!, geometry.getAttribute('aPart')];
  const corner = (at: number) => new Vector3().fromArray(places, order.getX(at) * 3).setZ(0);
  let area = 0;
  for (let at = 0; at < order.count; at += 3) {
    const [a, b, c] = [corner(at), corner(at + 1), corner(at + 2)];
    if (!part.getX(order.getX(at))) area += b.sub(a).cross(c.sub(a)).z / 2;
  }
  assert.ok(Math.abs(area / (Math.PI * DISH ** 2) - 1) < 0.02, String(area));

  // The gold has somewhere to go, and never leaves the dish.
  assert.ok(seams.length > 20 && seams.flat().every(([x, y]) => Math.hypot(x, y) < DISH + 0.1));
});

test('a colour is told apart into its three channels', () => {
  assert.deepEqual(channelsIn(0xff8000).map((channel) => Math.round(channel * 255)), [255, 128, 0]);
});
