import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  COATS, COLLARS, STRAY, type CatLook,
} from './cat';
import {
  drawVisit, PURRS_FOR, VISIT, type Doing,
} from './visit';

const drawnAt = (doing: Doing, since: number) => {
  const { pixels, width } = drawVisit(STRAY, doing, since);
  return pixels.flatMap((pixel, index) => (pixel ? [{ row: Math.floor(index / width), column: index % width }] : []));
};

test('the cat stands on the edge whatever it does, and hearts go up while it purrs', () => {
  for (const doing of ['coming', 'sitting', 'purring', 'leaving'] as const) {
    for (const since of [0, 1, 90]) assert.equal(Math.max(...drawnAt(doing, since).map(({ row }) => row)), VISIT.height - 1, doing);
  }
  const highest = (...moment: Parameters<typeof drawnAt>) => Math.min(...drawnAt(...moment).map(({ row }) => row));
  assert.equal(highest('sitting', 8), VISIT.height - 17);
  assert.ok(highest('purring', 8) < 10);
  assert.equal(highest('purring', PURRS_FOR), highest('sitting', 0));
});

test('it runs away on the side it came from', () => {
  const columns = (doing: 'coming' | 'leaving') => drawnAt(doing, 0).map(({ row, column }) => `${row} ${column}`).sort();
  const mirrored = drawnAt('leaving', 0).map(({ row, column }) => `${row} ${VISIT.width - 1 - column}`).sort();
  assert.deepEqual(mirrored, columns('coming'));
  assert.notDeepEqual(columns('leaving'), columns('coming'));
});

test('every coat is a cat of its own, and a collar shows on each of its poses', () => {
  const drawn = (coat: CatLook['coat'], collar: CatLook['collar'], doing: Doing) => drawVisit({ coat, collar }, doing, 1).pixels.map(String).join();
  assert.equal(new Set(COATS.map((coat) => drawn(coat, 'none', 'sitting'))).size, COATS.length);
  for (const doing of ['coming', 'sitting', 'purring', 'leaving'] as const) {
    assert.equal(new Set(COLLARS.map((collar) => drawn('grey', collar, doing))).size, COLLARS.length, doing);
  }
});
