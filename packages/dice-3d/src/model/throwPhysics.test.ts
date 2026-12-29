import assert from 'node:assert/strict';
import test from 'node:test';
import { Quaternion, Vec3 } from 'cannon-es';
import { dot, getDieMesh } from './dieMesh';
import { MAX_THROW_SPEED, simulateThrow, type DiePose } from './throwPhysics';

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
  const mixed = Array.from({ length: 80 }, (_, index) => [4, 6, 20, 10][index % 4]);
  const percentilePairs = Array.from({ length: 160 }, () => 10);
  for (const { sizes, width, height } of [
    { sizes: mixed, width: 26.7, height: 43.5 },
    { sizes: percentilePairs, width: 38, height: 63 },
  ]) {
    const { poses: frames } = simulateThrow(sizes, width, height, { random: seededRandom(24) });

    assert.ok(frames.length <= 500);
    assert.equal(frames.at(-1)!.length, sizes.length);
    frames.forEach((frame) => frame.forEach(({ position: [x, y, z], rotation }) => {
      assert.ok(Number.isFinite(z) && z > 0);
      assert.ok(Math.abs(x) < width / 2);
      assert.ok(Math.abs(y) < height / 2);
      assert.ok(Math.abs(Math.hypot(...rotation.toArray()) - 1) < 1e-5);
    }));
  }
});

test('the gesture alone gives a throw its speed and its spin', () => {
  const start = (speed: number, turn: { x: number; y: number; z: number }) => {
    const [[before], [after]] = simulateThrow([20], 40, 40, {
      random: seededRandom(7),
      gesture: {
        heading: 0,
        speed,
        origins: [{
          x: 0, y: 0, height: 4, rotation: new Quaternion(), turn,
        }],
      },
    }).poses;
    const { w } = after.rotation.mult(before.rotation.conjugate());
    return { travel: after.position[0] - before.position[0], turned: 2 * Math.acos(Math.min(1, Math.abs(w))) * 120 };
  };
  const still = { x: 0, y: 0, z: 0 };
  const [gentle, strong] = [start(4, still), start(40, still)];
  assert.ok(strong.travel > gentle.travel * 9);
  assert.ok(gentle.turned < 1);
  assert.ok(start(4, { x: 0, y: 0, z: 14 }).turned > 12);
});

test('without a gesture, strength and spin are set apart from each other', () => {
  const start = (power: number, spin: number) => simulateThrow([20], 18, 24, { power, spin, random: seededRandom(7) }).poses;
  const travel = ([[{ position: before }], [{ position: after }]]: DiePose[][]) => Math.hypot(after[0] - before[0], after[1] - before[1]);
  const pose = (frames: DiePose[][]) => frames[1][0].rotation.toArray();
  const [normal, strong, spinning, dropped] = [start(1, 1), start(3, 1), start(1, 3), start(0, 0)];
  assert.ok(travel(strong) > travel(normal) * 2.9);
  assert.deepEqual(pose(strong), pose(normal));
  assert.equal(travel(spinning), travel(normal));
  assert.notDeepEqual(pose(spinning), pose(normal));
  assert.equal(travel(dropped), 0);
  const held = dropped[0][0].rotation.toArray();
  assert.ok(pose(dropped).every((component, axis) => Math.abs(component - held[axis]) < 1e-10));
});

test('the strongest throw stays within the visible walls of a narrow display', () => {
  const origins = [-3, -1, 1, 3].map((x) => ({
    x, y: 0, turn: { x: 20, y: 20, z: 14 },
  }));
  for (const motion of [{ gesture: { heading: 1, speed: MAX_THROW_SPEED, origins } }, { power: 3, spin: 3 }]) {
    const { poses: frames } = simulateThrow([6, 10, 12, 20], 10, 24, { random: seededRandom(7), ...motion });
    for (const { position: [x, y, z] } of frames.flat()) {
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

test('a die thrown again leaps from where it lies, and lands beside those that stay', () => {
  const flat = new Quaternion();
  const lying = (sides: number, x: number, y: number) => {
    const { faces: [{ center, normal }] } = getDieMesh(sides, 1);
    // Whatever its face, a cube lies flat along the axes of the table.
    return { sides, pose: { position: [x, y, dot(center, normal)] as [number, number, number], rotation: flat } };
  };
  const around = [lying(6, -3, 0), lying(6, 3, 0), lying(6, 0, 4), lying(6, 0, -4)];
  const { pose } = lying(6, 0, 0);
  for (let seed = 1; seed <= 20; seed += 1) {
    const { poses } = simulateThrow([6, 8], 11, 16, { random: seededRandom(seed), again: { from: [pose, undefined], around } });
    assert.deepEqual(poses[0][0].position, pose.position);
    assert.ok(Math.max(...poses.map(([die]) => die.position[2])) > 1.8, 'it hardly left the table');
    // The one that joins it comes from above.
    assert.ok(poses[0][1].position[2] >= 5);
    poses.at(-1)!.forEach(({ position: [x, y, z] }, index) => {
      assert.ok(z < 1, `die ${index} lies on another, seed ${seed}`);
      around.forEach(({ pose: { position } }) => assert.ok(Math.hypot(x - position[0], y - position[1]) > 1.1, `die ${index} ends in another, seed ${seed}`));
    });
  }
  // Even without any strength, it does not stay there.
  const weak = simulateThrow([6], 11, 16, {
    random: seededRandom(2), power: 0, spin: 0, again: { from: [pose], around: [] },
  }).poses;
  assert.ok(Math.max(...weak.map(([die]) => die.position[2])) > 1.8);
});

/** How far a die travels and turns between two steps, per second. */
function pace(before: DiePose, after: DiePose) {
  const travel = Math.hypot(...after.position.map((value, axis) => value - before.position[axis])) * 120;
  const turn = 2 * Math.acos(Math.min(1, Math.abs(after.rotation.mult(before.rotation.conjugate()).w))) * 120;
  return { travel, turn };
}

/** Long enough for a player to read a die. One that teeters on an edge pauses for less. */
const READING_STEPS = 36;

/** The face a player reads on a die that has stopped, or nothing if it never does. */
function firstFaceSeen(sides: number, track: DiePose[]) {
  const { faces } = getDieMesh(sides, 1);
  let calm = 0;
  for (let step = 1; step < track.length; step += 1) {
    const after = track[step];
    const { travel, turn } = pace(track[step - 1], after);
    calm = travel < 1 && turn < 1.3 ? calm + 1 : 0;
    if (calm === READING_STEPS) {
      const heights = faces.map(({ normal }) => after.rotation.vmult(new Vec3(...normal)).z * (sides === 4 ? -1 : 1));
      return heights.indexOf(Math.max(...heights));
    }
  }
  return undefined;
}

test('a die that has stopped keeps the face it shows, even against an edge or another die', () => {
  // Toward a corner of a phone: this is where dice end up leaning.
  for (const [sizes, throws] of [[[20], 60], [[20, 20], 25], [[6, 6, 6, 6, 6, 6], 8]] as const) {
    for (let seed = 1; seed <= throws; seed += 1) {
      const random = seededRandom(seed * 7919);
      const origins = sizes.map((_, index) => ({ x: ((index % 3) - 1) * 1.9, y: Math.floor(index / 3) * 1.9, height: 2.6 }));
      const { poses, landingFaces } = simulateThrow([...sizes], 8, 19.6, {
        random, gesture: { heading: 1.18 + (random() - 0.5) * 0.4, speed: 20 + random() * 25, origins },
      });
      sizes.forEach((size, index) => {
        const seen = firstFaceSeen(size, poses.map((frame) => frame[index]));
        assert.ok(seen === undefined || seen === landingFaces[index], `d${size} among ${sizes.length}, seed ${seed}, changed its mind`);
      });
    }
  }
});

test('a die that nothing blocks rocks to a stop by itself', () => {
  // It only ever loses energy. Straightening it by hand would give it some.
  const energy = (before: DiePose, after: DiePose) => {
    const { travel, turn } = pace(before, after);
    return travel ** 2 / 2 + 0.3 * turn ** 2 + 65 * ((before.position[2] + after.position[2]) / 2);
  };
  for (const size of [12, 20]) {
    for (let seed = 1; seed <= 25; seed += 1) {
      const random = seededRandom(seed * 7919);
      const { poses } = simulateThrow([size], 90, 90, {
        random, gesture: { heading: random() * 6, speed: 12 + random() * 14, origins: [{ x: 0, y: 0, height: 2.5 }] },
      });
      // The last steps only take away the lean the solver leaves.
      const track = poses.slice(0, -15).map(([die]) => die);
      for (let step = 2; step < track.length; step += 1) {
        const { travel, turn } = pace(track[step - 1], track[step]);
        const gain = energy(track[step - 1], track[step]) - energy(track[step - 2], track[step - 1]);
        assert.ok(travel > 3 || turn > 4 || gain < 0.6, `d${size}, seed ${seed}, was straightened at step ${step}`);
      }
    }
  }
});

test('hexagonal trays bounce off the sloping walls for automatic and manual throws', () => {
  const width = 14;
  const height = 9;
  const gesture = { origins: [{ x: 0, y: 0 }], heading: 0.55, speed: 32 };
  for (const motion of [{ gesture }, {}]) {
    const { poses } = simulateThrow([20, 8, 12], width, height, {
      ...motion, hexagonal: true, random: seededRandom(12),
    });
    let furthest = 0;
    poses.forEach((frame) => frame.forEach(({ position: [x, y] }) => {
      const reach = Math.abs(x) / width + Math.abs(y) / (2 * height);
      furthest = Math.max(furthest, reach);
      assert.ok(reach < 0.5 && Math.abs(y) < height / 2);
    }));
    assert.ok(furthest > 0.4);
  }
});
