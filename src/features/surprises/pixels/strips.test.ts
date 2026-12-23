import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STRAY } from '@/features/appearance/pixels/cat';
import { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { readLook } from '@/features/appearance/avatarLook';
import { drawBard } from './bard';
import { DOOR_OPEN, drawDoor } from './door';
import { drawEmptiness, EMPTINESS, EMPTINESS_ENDS } from './emptiness';
import { everyoneBy, FAMILY, setUpFamily } from './family';
import { DOG_SITS, drawGarden, FETCH_LASTS } from './garden';
import { drawMachine, MACHINE_ANSWERS, MACHINE_ENDS } from './machine';
import { drawMimic } from './mimic';
import { STRIP } from './strip';
import { drawTavern } from './tavern';
import { drawTower, TOWER_ENDS } from './tower';
import { drawWhelp, LAIR } from './whelp';
import {
  CURLED_UP, drawTheft, drawWall, THEFT, THEFT_ENDS,
} from './wall';

const difference = (one: PixelGrid, other: PixelGrid) => one.pixels.filter((pixel, index) => String(pixel) !== String(other.pixels[index])).length;

test('every scene of the search fills its stage, from the first picture to the last', () => {
  const scenes: [string, (tick: number) => PixelGrid][] = [
    ['wall', (tick) => drawWall(STRAY, tick)], ['ivy', (tick) => drawWall(null, tick)], ['tavern', drawTavern], ['chest', (tick) => drawMimic(tick, null)], ['mimic', (tick) => drawMimic(tick, tick)], ['tower', drawTower], ['door', drawDoor], ['machine', drawMachine], ['garden', (tick) => drawGarden(tick, null)], ['ball', (tick) => drawGarden(tick, tick)], ['bard', drawBard],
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

test('something goes by on the table where there is no die, then nothing does', () => {
  for (let tick = 0; tick <= EMPTINESS_ENDS; tick += 1) {
    const picture = drawEmptiness(tick);
    assert.deepEqual([picture.width, picture.height], [EMPTINESS.width, EMPTINESS.height]);
    assert.ok(picture.pixels.every(Boolean));
  }
  assert.ok(difference(drawEmptiness(36), drawEmptiness(66)) > 100);
});

test('the keeper of the purse opens an eye when some of it goes away', () => {
  const [asleep, awake] = [drawWhelp(3, null), drawWhelp(3, 2)];
  assert.deepEqual([asleep.width, asleep.height], [LAIR.width, LAIR.height]);
  assert.ok(difference(asleep, awake) > 20);
});

test('they come one by one to the fire, and everybody is there at the end', () => {
  const family = setUpFamily(readLook({}), STRAY, { first: 10, pace: 20 });
  const last = everyoneBy(10, 20);
  const pictures = Array.from({ length: 8 }, (_, guest) => family(9 + guest * 20));
  pictures.forEach((picture) => {
    assert.deepEqual([picture.width, picture.height], [FAMILY.width, FAMILY.height]);
    assert.ok(picture.pixels.every(Boolean));
  });
  pictures.slice(1).forEach((picture, index) => assert.ok(difference(picture, pictures[index]) > 40, `${index}`));
  assert.ok(difference(family(last), family(last, true)) > 20);
});

test('the machine thinks, goes dark, then answers, and nothing moves in the end', () => {
  assert.ok(difference(drawMachine(10), drawMachine(30)) > 100);
  assert.ok(difference(drawMachine(MACHINE_ANSWERS - 2), drawMachine(MACHINE_ANSWERS + 8)) > 1500);
  // Something falls behind the window, twice.
  assert.ok(difference(drawMachine(MACHINE_ENDS - 28), drawMachine(MACHINE_ENDS)) > 40);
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
