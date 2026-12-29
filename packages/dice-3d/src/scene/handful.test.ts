import assert from 'node:assert/strict';
import test from 'node:test';
import { simulateThrow, type TablePoint } from '../model/throwPhysics';
import { handReach, layoutTable } from './diceLayout';
import { createHandful } from './handful';

const FRAME = 1 / 60;
const GIRTH = 0.8;
const REACH = { x: 12, y: 9 };

function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = ((state * 1664525) + 1013904223) % (2 ** 32);
    return state / (2 ** 32);
  };
}

const row = (count: number) => Array.from({ length: count }, (_, index) => ({ x: (index - (count - 1) / 2) * 2.45, y: 0 }));
const distance = (one: TablePoint, other: TablePoint) => Math.hypot(one.x - other.x, one.y - other.y);
const closest = (spots: TablePoint[]) => Math.min(...spots.flatMap((one, index) => spots.slice(index + 1).map((other) => distance(one, other))));
const farthest = (spots: TablePoint[], from: TablePoint) => Math.max(...spots.map((spot) => distance(spot, from)));

function pickUp(count: number, held: number, seed = 1) {
  const places = row(count);
  const handful = createHandful(places.map(() => GIRTH), places, { random: seededRandom(seed) });
  handful.grab(held);
  /** Holds the hand there, and returns every frame drawn meanwhile. */
  const hold = (seconds: number, to: TablePoint) => Array.from({ length: Math.round(seconds / FRAME) }, () => {
    handful.carry(FRAME, to, REACH);
    return handful.spots;
  });
  return { places, handful, hold };
}

test('the other dice bunch up around the held one, which does not leave the pointer', () => {
  const { places, hold } = pickUp(8, 0);
  const frames = hold(1.5, places[0]);
  assert.ok(frames.every((spots) => distance(spots[0], places[0]) < 1e-9));
  assert.ok(farthest(places, places[0]) > 17);
  assert.ok(farthest(frames.at(-1)!, places[0]) < 3.6);
  assert.ok(frames.every((spots) => closest(spots) > GIRTH * 2 - 0.12));
});

test('the dice are snatched up from the closest to the farthest, without a jump', () => {
  const { places, hold } = pickUp(6, 0);
  const frames = [places, ...hold(1, places[0])];
  const leaves = places.map((place, index) => frames.findIndex((spots) => distance(spots[index], place) > 0.05));
  assert.deepEqual(leaves.slice(1), leaves.slice(1).sort((one, other) => one - other));
  assert.ok(leaves[5] > leaves[1]);
  frames.slice(1).forEach((spots, frame) => spots.forEach((spot, index) => assert.ok(distance(spot, frames[frame][index]) < 1)));
});

test('the bunch follows the gesture and piles up in a corner under the pointer', () => {
  const { places, hold } = pickUp(8, 3);
  hold(1, places[3]);
  const carried = Array.from({ length: 24 }, (_, step) => hold(FRAME, { x: places[3].x + step * 0.35, y: step * 0.1 })[0]).at(-1)!;
  assert.ok(farthest(carried, carried[3]) < 4.5);

  const [cornered] = hold(1, { x: 40, y: 40 }).slice(-1);
  assert.deepEqual(cornered[3], REACH);
  assert.ok(cornered.every(({ x, y }) => x <= REACH.x && y <= REACH.y));
  assert.ok(closest(cornered) > GIRTH * 2 - 0.15);
  assert.ok(farthest(cornered, REACH) < 7);
});

test('gathered dice are stirred, never shaken', () => {
  const { places, hold } = pickUp(8, 0);
  hold(1.5, places[0]);
  const frames = hold(4, places[0]);
  assert.ok(distance(frames[0][5], frames.at(-1)![5]) > 0.3);
  frames.slice(2).forEach((spots, frame) => spots.forEach(({ x, y }, index) => {
    const [before, previous] = [frames[frame][index], frames[frame + 1][index]];
    assert.ok(Math.hypot(x - 2 * previous.x + before.x, y - 2 * previous.y + before.y) < 0.08);
  }));
});

test('dice put back go home, around those in their way', () => {
  const { places, handful, hold } = pickUp(5, 2);
  hold(1.5, { x: 6, y: 4 });
  const frames = Array.from({ length: 60 }, () => {
    handful.putBack(FRAME, places);
    return handful.spots;
  });
  assert.ok(frames.every((spots) => closest(spots) > GIRTH * 2 - 0.1));
  frames.at(-1)!.forEach((spot, index) => assert.ok(distance(spot, places[index]) < 0.02));

  // Straight at each other: the worst case.
  const swapped = createHandful([GIRTH, GIRTH], [places[1], places[0]]);
  for (let frame = 0; frame < 90; frame += 1) swapped.putBack(FRAME, places.slice(0, 2));
  assert.ok(distance(swapped.spots[0], places[0]) < 0.02);
});

test('without animation, the dice are in the hand, then home, from the first drawing', () => {
  const places = row(5);
  const handful = createHandful(places.map(() => GIRTH), places, { stir: 0 });
  handful.grab(4);
  handful.carryAtOnce({ x: 2, y: 3 }, REACH);
  assert.deepEqual(handful.spots[4], { x: 2, y: 3 });
  assert.ok(farthest(handful.spots, { x: 2, y: 3 }) < 2.6);
  handful.putBack(Infinity, places);
  assert.deepEqual(handful.spots, places);
});

test('a tight handful is thrown as one, without bursting', () => {
  for (let seed = 1; seed <= 8; seed += 1) {
    const { places, handful, hold } = pickUp(8, 0, seed);
    hold(1, places[0]);
    handful.release(0, { x: places[0].x + 1, y: 0.5 }, REACH);
    const { poses } = simulateThrow(places.map(() => 6), 26, 20, {
      random: seededRandom(seed), gesture: { heading: 0, speed: 20, origins: handful.spots },
    });
    const early = poses.slice(0, 13).map((frame) => frame.map(({ position: [x, y] }) => ({ x, y })));
    early.slice(1).forEach((spots, step) => spots.forEach((spot, index) => {
      // At most the 23 radii per second of the liveliest die, plus the push of a neighbor.
      assert.ok(distance(spot, early[step][index]) * 120 < 34);
    }));
    assert.ok(early.at(-1)!.every(({ x }, index) => x > early[0][index].x + 0.8));
  }
});

test('a die can be dragged sideways on a phone and follows the sloped sides of the tray', () => {
  const { handful } = pickUp(1, 0);
  const reach = handReach(layoutTable(330, 350, 1, 1.65, true));
  handful.carryAtOnce({ x: 20, y: 0 }, reach);
  const middle = handful.spots[0].x;
  assert.ok(middle > 0.75);
  handful.release(0, { x: 20, y: 20 }, reach);
  assert.ok(handful.spots[0].x < middle);
  assert.equal(handful.spots[0].y, reach.y);
});
