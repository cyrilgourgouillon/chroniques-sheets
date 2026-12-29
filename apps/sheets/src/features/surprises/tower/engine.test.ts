import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  advance, carry, createTower, letGo, tilt, turn, type Tower,
} from './engine';
import {
  createBody, meet, step, type Body, type World,
} from './physics';
import {
  RADIUS, SHAPES, SIDES, type Sides,
} from './shapes';

const FRAME = 1 / 60;
const VIEW = { width: 460, height: 240 };
/** Half of the height of a cube. */
const HALF = RADIUS / Math.sqrt(3);

const wait = (tower: Tower, seconds: number, until: (tower: Tower) => boolean = () => false) => {
  for (let time = 0; time < seconds && !until(tower); time += FRAME) advance(tower, FRAME);
};
/** Brings the hand there, then opens it. */
function put(tower: Tower, x: number, y: number) {
  carry(tower, x - tower.target.x, y - tower.target.y);
  wait(tower, 1);
  letGo(tower);
  wait(tower, 8, ({ phase }) => phase !== 'falling');
}
/** Gives another die than the one that chance has given. */
const handedOver = (tower: Tower, sides: Sides) => {
  const state = tower;
  const angle = SHAPES[sides].flats[0];
  const die = Object.assign(createBody(SHAPES[sides].outline, 0, tower.target.y, { angle }), { id: 1, sides });
  state.world.bodies[state.world.bodies.length - 1] = die;
  state.dice[state.dice.length - 1] = die;
  state.held = die;
  state.target.angle = angle;
};
/** Cubes, one on top of the other. */
const pile = (tower: Tower, count: number, shift = 0) => {
  for (let index = 0; index < count; index += 1) {
    handedOver(tower, 6);
    put(tower, index % 2 ? shift : -shift, -index * 2 * HALF - HALF - 2);
    assert.equal(tower.phase, 'holding', `the cube ${index + 1} stands`);
  }
};

/** How far each pair of bodies goes one into the other. */
const deepest = (bodies: readonly Body[]) => Math.max(0, ...bodies.flatMap((a, index) => bodies.slice(index + 1).flatMap((b) => meet(a, b)?.touches.map(({ gap }) => -gap) ?? [])));

test('a die put down stays where it is, and the next one is handed over', () => {
  for (const sides of SIDES) {
    const tower = createTower({ ...VIEW, seed: 3 });
    handedOver(tower, sides);
    put(tower, 4, -30);
    assert.equal(tower.phase, 'holding', `d${sides}`);
    assert.equal(tower.count, 1);
    const [{ x, angle }] = tower.dice;
    wait(tower, 20);
    assert.ok(Math.abs(tower.dice[0].x - x) < 0.4 && Math.abs(tower.dice[0].angle - angle) < 0.02, `d${sides} crept by ${tower.dice[0].x - x}`);
  }
});

test('each side of each die has another one across from it: whatever the die, there is something to build on', () => {
  for (const sides of SIDES) {
    const { outline, flats } = SHAPES[sides];
    assert.equal(outline.length, flats.length);
    for (const flat of flats) {
      assert.ok(flats.some((other) => Math.abs(Math.abs(other - flat) - Math.PI) < 1e-6), `d${sides} ${flat}`);
      // Once it is turned that way, two of its corners are as low as each other.
      const rows = outline.map(({ x, y }) => x * Math.sin(flat) + y * Math.cos(flat));
      assert.equal(rows.filter((row) => Math.max(...rows) - row < 1e-6).length, 2, `d${sides} ${flat}`);
    }
  }
});

test('a tap lays the die on its next side, and comes back after a whole turn', () => {
  for (const sides of SIDES) {
    const tower = createTower({ ...VIEW, seed: 1 });
    handedOver(tower, sides);
    const { flats } = SHAPES[sides];
    const from = tower.target.angle;
    flats.forEach(() => turn(tower));
    assert.ok(Math.abs(tower.target.angle - from - 2 * Math.PI) < 1e-6);
    turn(tower, -1);
    tilt(tower, -0.1);
    turn(tower);
    assert.ok(Math.abs(tower.target.angle - from - 2 * Math.PI) > 0.1, 'the last side is not the first one');
    put(tower, 0, -30);
    assert.equal(tower.count, 1);
  }
});

test('a dozen cubes can be piled up, and stand for as long as one likes: the view follows the last ones', () => {
  const tower = createTower({ ...VIEW, seed: 5 });
  pile(tower, 12, 1);
  assert.equal(tower.count, 12);
  assert.ok(Math.abs(tower.summit - 24 * HALF) < 2, `${tower.summit}`);
  assert.ok(tower.summit > tower.lift && tower.summit < tower.lift + VIEW.height - 50, 'the last ones are in sight, with some room above');
  assert.ok(tower.target.y < -tower.summit, 'the hand has climbed as well');
  // It does not go under what is seen.
  carry(tower, 60, 999);
  assert.ok(tower.target.y < -tower.lift);
  carry(tower, -60, -999);
  wait(tower, 30);
  assert.equal(tower.phase, 'holding');
});

test('the foot of the tower may stand anywhere on the bar, and nothing else may', () => {
  const tower = createTower({ ...VIEW, seed: 2 });
  put(tower, 90, -30);
  assert.equal(tower.phase, 'holding');
  assert.ok(Math.abs(tower.target.x - 90) < 1, 'the next one is handed over above it');
  put(tower, 40, -30);
  assert.equal(tower.phase, 'fallen');
  assert.equal(tower.count, 1, 'only what stood before counts');
});

test('more than half of a die over the edge falls, less does not', () => {
  for (const [shift, stands] of [[HALF - 2, true], [HALF + 3, false]] as const) {
    const tower = createTower({ ...VIEW, seed: 2 });
    pile(tower, 1);
    handedOver(tower, 6);
    put(tower, shift, -3 * HALF - 2);
    assert.equal(tower.phase, stands ? 'holding' : 'fallen', `${shift}`);
  }
});

test('the hand bumps into the tower rather than going through it', () => {
  const tower = createTower({ ...VIEW, seed: 4 });
  pile(tower, 1);
  carry(tower, 40 - tower.target.x, -HALF - tower.target.y);
  wait(tower, 1);
  carry(tower, -36, 0);
  let depth = 0;
  wait(tower, 1.5, ({ world }) => { depth = Math.max(depth, deepest(world.bodies)); return false; });
  assert.ok(tower.dice[0].x < -5, 'what is pushed goes away');
  assert.ok(depth < 1.5, `${depth}`);
});

test('nothing sinks into anything, however the dice are thrown together', () => {
  const box = [[-40, -90, -34, 0], [34, -90, 40, 0], [-90, 0, 90, 20]].map(([left, top, right, bottom]) => createBody(
    [{ x: left, y: top }, { x: right, y: top }, { x: right, y: bottom }, { x: left, y: bottom }],
    (left + right) / 2,
    (top + bottom) / 2,
    { density: 0 },
  ));
  const dice = Array.from({ length: 14 }, (_, index) => createBody(SHAPES[SIDES[index % 5]].outline, ((index * 17) % 40) - 20, -20 - index * 24, { angle: index }));
  const world: World = { bodies: [...box, ...dice], contacts: [] };
  for (let time = 0; time < 6; time += 1 / 120) step(world);
  assert.ok(deepest(world.bodies) < 0.6, `${deepest(world.bodies)}`);
  dice.forEach(({
    x, y, vx, vy,
  }) => assert.ok(Math.abs(x) < 34 && y < 0 && Math.hypot(vx, vy) < 1, `${x} ${y} ${vx} ${vy}`));
});

test('a die tells where it has landed as soon as it does, and the next one starts afresh', () => {
  const tower = createTower({ ...VIEW, seed: 3 });
  pile(tower, 1);
  assert.deepEqual(tower.touched, []);
  handedOver(tower, 6);
  carry(tower, 0, -3 * HALF - 6 - tower.target.y);
  wait(tower, 1);
  letGo(tower);
  wait(tower, 1, ({ landed }) => landed);
  assert.equal(tower.phase, 'falling', 'it has not settled yet');
  assert.equal(tower.touched.length, 2);
  tower.touched.forEach(({ y }) => assert.ok(Math.abs(y + 2 * HALF) < 1, `${y}`));
  wait(tower, 4, ({ phase }) => phase === 'holding');
  assert.deepEqual(tower.touched, []);
  // What falls on the bar gives nothing.
  put(tower, 60, -30);
  assert.deepEqual([tower.phase, tower.touched], ['fallen', []]);
});

test('the same seed hands over the same dice, and each round has them all', () => {
  const dice = (seed: number) => {
    const tower = createTower({ ...VIEW, seed });
    const seen: Sides[] = [tower.dice[0].sides];
    for (let index = 0; index < 13; index += 1) {
      seen.push(tower.next);
      Object.assign(tower, {
        phase: 'falling', held: null, landed: true, releasedAt: -10,
      });
      advance(tower, FRAME);
    }
    return seen;
  };
  assert.deepEqual(dice(7), dice(7));
  assert.notDeepEqual(dice(7), dice(8));
  assert.equal(dice(7)[0], 6, 'a cube comes first');
  assert.deepEqual(new Set(dice(9).slice(1, 7)), new Set(SIDES));
});

test('a cat that has waited long enough brings down what still stands', () => {
  const fall = (catAt: number | null) => {
    const tower = createTower({ ...VIEW, seed: 6, catAt });
    pile(tower, 4);
    put(tower, 60, -30);
    assert.equal(tower.phase, 'fallen');
    wait(tower, 4);
    return tower;
  };
  const standing = ({ dice }: Tower) => dice.filter(({ y }) => y < -20).length;
  assert.equal(standing(fall(null)), 3);
  const tower = fall(80);
  assert.ok(standing(tower) < 2);
  assert.equal(tower.cat?.phase, 'landed');
  assert.equal(tower.count, 4);
});

test('nothing answers any more once a die has fallen', () => {
  const tower = createTower({ ...VIEW, seed: 6 });
  pile(tower, 1);
  put(tower, 60, -30);
  assert.equal(tower.phase, 'fallen');
  const before = { ...tower.target };
  carry(tower, 10, 10);
  turn(tower);
  tilt(tower, 1);
  letGo(tower);
  wait(tower, 1);
  assert.deepEqual([tower.phase, tower.target, tower.dice.length, tower.count], ['fallen', before, 2, 1]);
});

test('a second lasts a second, whatever the screen', () => {
  for (const hertz of [60, 75, 90, 120, 144, 165, 240]) {
    const tower = createTower({ ...VIEW, seed: 1 });
    for (let picture = 0; picture < hertz; picture += 1) advance(tower, 1 / hertz);
    assert.ok(Math.abs(tower.time - 1) < 0.01, `${hertz} Hz: ${tower.time}`);
  }
});
