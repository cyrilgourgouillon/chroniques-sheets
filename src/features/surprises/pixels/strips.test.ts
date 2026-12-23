import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STRAY } from '@/features/appearance/pixels/cat';
import { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { DOOR_OPEN, drawDoor } from './door';
import { DOG_SITS, drawGarden, FETCH_LASTS } from './garden';
import { drawMimic } from './mimic';
import { STRIP } from './strip';
import { drawTavern } from './tavern';
import { drawTower, TOWER_ENDS } from './tower';
import {
  CURLED_UP, drawTheft, drawWall, THEFT, THEFT_ENDS,
} from './wall';

const difference = (one: PixelGrid, other: PixelGrid) => one.pixels.filter((pixel, index) => String(pixel) !== String(other.pixels[index])).length;

test('every scene of the search fills its stage, from the first picture to the last', () => {
  const scenes: [string, (tick: number) => PixelGrid][] = [
    ['wall', (tick) => drawWall(STRAY, tick)], ['ivy', (tick) => drawWall(null, tick)], ['tavern', drawTavern], ['chest', (tick) => drawMimic(tick, null)], ['mimic', (tick) => drawMimic(tick, tick)], ['tower', drawTower], ['door', drawDoor], ['garden', (tick) => drawGarden(tick, null)], ['ball', (tick) => drawGarden(tick, tick)],
  ];
  for (const [name, draw] of scenes) {
    for (const tick of [0, 5, 21, DOOR_OPEN, 57, CURLED_UP, TOWER_ENDS, 400]) {
      const picture = draw(tick);
      assert.deepEqual([picture.width, picture.height], [STRIP.width, STRIP.height], name);
      assert.ok(picture.pixels.every(Boolean), `${name} ${tick}`);
    }
  }
});

test('the word brings the cat, the fire and the door', () => {
  assert.ok(difference(drawWall(STRAY, 0), drawWall(STRAY, CURLED_UP)) > 60);
  assert.ok(difference(drawTower(0), drawTower(50)) > 300);
  assert.ok(difference(drawDoor(12), drawDoor(DOOR_OPEN)) > 300);
  assert.ok(difference(drawMimic(3, null), drawMimic(3, 2)) > 200);
});

test('the dog comes out of its bush, runs after the ball and brings it back to its place', () => {
  assert.ok(difference(drawGarden(0, null), drawGarden(DOG_SITS, null)) > 150);
  // Thrown before it is seated, the ball waits.
  assert.equal(difference(drawGarden(8, -4), drawGarden(8, null)), 0);
  assert.ok(difference(drawGarden(60, 0), drawGarden(60, 14)) > 300);
  // It ends where it was, the ball and a smile aside.
  assert.ok(difference(drawGarden(60, FETCH_LASTS), drawGarden(60, null)) < 260);
  assert.equal(difference(drawGarden(60, FETCH_LASTS), drawGarden(60, FETCH_LASTS + 90)), 0);
});

test('the die leaves the table, with or without a cat', () => {
  for (const cat of [STRAY, null]) {
    const draw = (tick: number) => drawTheft(new PixelGrid(THEFT.width, THEFT.height), cat, tick).pixels.filter(Boolean).length;
    assert.ok(draw(0) > 40);
    assert.equal(draw(THEFT_ENDS), 0);
  }
});
