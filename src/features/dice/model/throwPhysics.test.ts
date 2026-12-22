import assert from 'node:assert/strict';
import test from 'node:test';
import { Vec3 } from 'cannon-es';
import { dot, getDieMesh } from './dieMesh';
import { simulateThrow } from './throwPhysics';

const DICE = [4, 6, 8, 10, 12, 20];

function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = ((state * 1664525) + 1013904223) % (2 ** 32);
    return state / (2 ** 32);
  };
}

test('mixed dice bounce off the table and change course after midair collisions', () => {
  const { poses: frames } = simulateThrow([6, 20, 10, 4, 8, 12, 10], 11, 8, { random: seededRandom(0) });

  const impacts = frames.slice(2).flatMap((frame, index) => frame.map((die, dieIndex) => {
    const before = frames[index][dieIndex];
    const previous = frames[index + 1][dieIndex];
    const [x, y, z] = previous.position;
    const velocityZ = die.position[2] - z;
    const accelerationX = die.position[0] - 2 * x + before.position[0];
    const accelerationY = die.position[1] - 2 * y + before.position[1];
    const accelerationZ = velocityZ - (z - before.position[2]);
    return {
      floor: z < 1.05 && accelerationZ > 0.05 && velocityZ > 0.01,
      midair: Math.abs(x) < 4.4 && Math.abs(y) < 2.9 && z > 1.1
        && Math.hypot(accelerationX, accelerationY) > 0.02,
      wall: (Math.abs(x) > 4.48 && Math.abs(accelerationX) > 0.035)
        || (Math.abs(y) > 2.98 && Math.abs(accelerationY) > 0.035),
    };
  }));

  assert.ok(impacts.some(({ floor }) => floor));
  assert.ok(impacts.some(({ midair }) => midair));
  assert.ok(impacts.some(({ wall }) => wall));
});

test('doubled critical rolls stay finite and inside tables scaled to the number of dice', () => {
  const mixed = Array.from({ length: 40 }, (_, index) => [4, 6, 20, 10][index % 4]);
  const percentilePairs = Array.from({ length: 80 }, () => 10);
  for (const { sizes, width, height } of [
    { sizes: mixed, width: 12.25, height: 22 },
    { sizes: percentilePairs, width: 26.7, height: 43.5 },
  ]) {
    const { poses: frames } = simulateThrow(sizes, width, height, { random: seededRandom(24) });

    assert.ok(frames.length <= 440);
    assert.equal(frames.at(-1)!.length, sizes.length);
    frames.forEach((frame) => frame.forEach(({ position: [x, y, z], rotation }) => {
      assert.ok(Number.isFinite(z) && z > 0);
      assert.ok(Math.abs(x) < width / 2);
      assert.ok(Math.abs(y) < height / 2);
      assert.ok(Math.abs(Math.hypot(...rotation.toArray()) - 1) < 1e-5);
    }));
  }
});

test('throw power and spin change the initial motion independently', () => {
  const start = (power: number, spin: number) => simulateThrow([20], 18, 24, {
    power, spin, random: seededRandom(7),
  }).poses;
  const normal = start(1, 1);
  const strong = start(3, 1);
  const fastSpin = start(1, 3);
  const drop = start(0, 0);
  const firstStep = (frames: ReturnType<typeof start>) => {
    const [[{ position: before }], [{ position: after }]] = frames;
    return Math.hypot(after[0] - before[0], after[1] - before[1]);
  };
  assert.ok(firstStep(strong) > firstStep(normal) * 2.9);
  assert.equal(firstStep(fastSpin), firstStep(normal));
  assert.equal(firstStep(drop), 0);
  assert.deepEqual(strong[1][0].rotation.toArray(), normal[1][0].rotation.toArray());
  assert.notDeepEqual(fastSpin[1][0].rotation.toArray(), normal[1][0].rotation.toArray());
  const initialRotation = drop[0][0].rotation.toArray();
  assert.ok(drop[1][0].rotation.toArray().every((component, index) => Math.abs(component - initialRotation[index]) < 1e-10));
});

test('maximum launch power respects the visible walls on a narrow display', () => {
  const { poses: frames } = simulateThrow([6, 10, 12, 20], 10, 24, {
    power: 3, spin: 3, random: seededRandom(7),
  });
  for (const frame of frames) {
    for (const { position: [x, y, z] } of frame) {
      assert.ok(Math.abs(x) < 5 && Math.abs(y) < 12);
      assert.ok(Number.isFinite(z) && z > 0);
    }
  }
});

test('a grouped manual throw starts each die at its own origin with a shared heading', () => {
  const origins = [{ x: -3, y: -1 }, { x: 0, y: -1 }, { x: 3, y: -1 }];
  const { poses: frames } = simulateThrow([6, 10, 20], 20, 20, {
    random: seededRandom(7),
    gesture: { heading: 0, speed: 20, origins },
  });
  assert.deepEqual(frames[0].map(({ position }) => position.slice(0, 2)), origins.map(({ x, y }) => [x, y]));
  assert.ok(frames[1].every(({ position }, index) => position[0] > frames[0][index].position[0]));
});

test('a die leaves the hand from the pose it was held in, clear of the table', () => {
  const rotation = {
    x: 0.5, y: 0.5, z: -0.5, w: 0.5,
  };
  const release = (height: number) => simulateThrow([20], 20, 20, {
    random: seededRandom(5),
    gesture: {
      heading: 0,
      speed: 20,
      origins: [{
        x: 1, y: 2, height, rotation,
      }],
    },
  }).poses[0][0];
  assert.deepEqual(release(2.4).position, [1, 2, 2.4]);
  assert.deepEqual(release(2.4).rotation.toArray(), Object.values(rotation));
  assert.ok(release(0.2).position[2] > 1);
});

test('every die comes to rest flat on the table, on its landing face and beside the others', () => {
  const throws = [...DICE.map((sides) => [sides]), [6, 6, 6, 6, 6, 6, 6, 6], [20, 20, 4, 8, 10, 12]];
  throws.forEach((sizes) => {
    for (let seed = 1; seed <= 12; seed += 1) {
      const { poses, landingFaces } = simulateThrow(sizes, 9, 16, { random: seededRandom(seed) });
      poses.at(-1)!.forEach(({ position: [, , z], rotation }, index) => {
        const { faces } = getDieMesh(sizes[index], 1);
        const { normal, center } = faces[landingFaces[index]];
        const up = rotation.vmult(new Vec3(...normal)).z;
        const name = `d${sizes[index]} in ${sizes.length} dice, seed ${seed}`;
        assert.ok(Math.abs(up - (sizes[index] === 4 ? -1 : 1)) < 1e-6, `${name} leans`);
        assert.ok(Math.abs(z - dot(center, normal)) < 1e-6, `${name} floats`);
      });
    }
  });
});

test('a die released without speed drops where it was held', () => {
  const { poses } = simulateThrow([6], 20, 20, {
    random: seededRandom(3), gesture: { heading: 0, speed: 0, origins: [{ x: 2, y: 3 }] },
  });
  const [x, y] = poses.at(-1)![0].position;
  assert.ok(Math.hypot(x - 2, y - 3) < 3);
});
