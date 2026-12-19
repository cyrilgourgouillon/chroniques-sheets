import assert from 'node:assert/strict';
import test from 'node:test';
import { simulateThrow } from './throwPhysics';

function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = ((state * 1664525) + 1013904223) % (2 ** 32);
    return state / (2 ** 32);
  };
}

test('mixed dice bounce off the table and change course after midair collisions', () => {
  const frames = simulateThrow([6, 20, 10, 4, 8, 12, 10], 11, 8, seededRandom(0));

  const impacts = frames.slice(2).flatMap((frame, index) => frame.map((die, dieIndex) => {
    const before = frames[index][dieIndex];
    const previous = frames[index + 1][dieIndex];
    const [x, y, z] = previous.position;
    const velocityZ = die.position[2] - z;
    const accelerationX = die.position[0] - 2 * x + before.position[0];
    const accelerationY = die.position[1] - 2 * y + before.position[1];
    const accelerationZ = velocityZ - (z - before.position[2]);
    return {
      floor: previous.heightAboveTable < 0.04 && accelerationZ > 0.05 && velocityZ > 0.01,
      midair: Math.abs(x) < 4.4 && Math.abs(y) < 2.9 && previous.heightAboveTable > 0.1
        && Math.hypot(accelerationX, accelerationY) > 0.02,
      wall: (Math.abs(x) > 4.48 && Math.abs(accelerationX) > 0.035)
        || (Math.abs(y) > 2.98 && Math.abs(accelerationY) > 0.035),
    };
  }));

  assert.ok(impacts.some(({ floor }) => floor));
  assert.ok(impacts.some(({ midair }) => midair));
  assert.ok(impacts.some(({ wall }) => wall));
  assert.ok(frames.at(-1)!.every(({ heightAboveTable }) => heightAboveTable < 0.02));
});

test('doubled critical rolls stay finite and inside tables scaled to the number of dice', () => {
  const mixed = Array.from({ length: 40 }, (_, index) => [4, 6, 20, 10][index % 4]);
  const percentilePairs = Array.from({ length: 80 }, () => 10);
  for (const { sizes, width, height } of [
    { sizes: mixed, width: 12.25, height: 22 },
    { sizes: percentilePairs, width: 26.7, height: 43.5 },
  ]) {
    const frames = simulateThrow(sizes, width, height, seededRandom(24));

    assert.ok(frames.length <= 301);
    assert.equal(frames.at(-1)!.length, sizes.length);
    frames.forEach((frame) => frame.forEach(({ position: [x, y, z], rotation }) => {
      assert.ok(Number.isFinite(z) && z > 0);
      assert.ok(Math.abs(x) < width / 2);
      assert.ok(Math.abs(y) < height / 2);
      assert.ok(Math.abs(Math.hypot(...rotation.toArray()) - 1) < 1e-5);
    }));
  }
});
