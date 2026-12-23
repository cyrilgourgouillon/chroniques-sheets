import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Vector3 } from 'three';
import { createWobble } from './wobble';

const FRAME = 1 / 60;

test('a jelly that falls is squashed as it lands, trembles, then keeps still', () => {
  const [wobble, position] = [createWobble(), new Vector3(0, 0, 4)];
  const frames = Array.from({ length: 150 }, (_, frame) => {
    position.z = Math.max(0.8, 4 - 9 * (frame * FRAME));
    const { x, y, z } = wobble.feel(position, frame * FRAME).clone();
    return {
      x, y, z, isStill: wobble.isStill,
    };
  });
  const landing = Math.ceil((4 - 0.8) / 9 / FRAME);
  const after = frames.slice(landing, landing + 12);
  assert.ok(Math.min(...after.map(({ z }) => z)) < 0.92, 'flatter');
  assert.ok(Math.max(...after.map(({ x }) => x)) > 1.03, 'and wider');
  // It gives way as much on both sides, and never loses anything.
  frames.forEach(({ x, y, z }) => {
    assert.ok(Math.abs(x - y) < 1e-9 && Math.abs(x * y * z - 1) < 1e-9);
    assert.ok(z > 0.6 && z < 1.6);
  });
  assert.equal(frames[landing + 2].isStill, false);
  assert.equal(frames[frames.length - 1].isStill, true);
});

test('a slow frame, or a hand that jumps, does not tear it apart', () => {
  const [wobble, position] = [createWobble(), new Vector3()];
  for (let seconds = 0; seconds < 3; seconds += 0.25) {
    position.set(Math.sin(seconds * 90) * 20, Math.cos(seconds * 70) * 20, 1);
    const { x, y, z } = wobble.feel(position, seconds);
    assert.ok([x, y, z].every((size) => size > 0.55 && size < 1.8), String([x, y, z]));
  }
});
