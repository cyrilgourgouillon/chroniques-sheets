import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PixelGrid } from '@chroniques/common/pixels';
import { RACES } from '@chroniques/portrait';
import { readLook } from '../../avatarLook';
import { STRAY } from '../cat';
import { TOAST_FOR } from './cheers';
import { headAt, setUpParty, type PlaceName } from './party';
import { PARTY, SEATS } from './place';

const difference = (one: PixelGrid, other: PixelGrid) => one.pixels.filter((pixel, index) => String(pixel) !== String(other.pixels[index])).length;
const party = Array.from({ length: SEATS.length }, (_, index) => readLook({ avatar_race: RACES[index % RACES.length].value }));
const headOf = (picture: PixelGrid, seat: number) => {
  const {
    left, top, width, height,
  } = headAt(seat);
  return picture.crop(Math.round(left * PARTY.width), Math.round(top * PARTY.height), Math.round(width * PARTY.width), Math.round(height * PARTY.height));
};

test('the inn has no hole in its walls, from one guest to a full table', () => {
  for (let guests = 1; guests <= SEATS.length; guests += 1) {
    const picture = setUpParty(party.slice(0, guests))({ tick: 5, cat: STRAY });
    assert.deepEqual([picture.width, picture.height], [PARTY.width, PARTY.height]);
    assert.ok(picture.pixels.every(Boolean), `${guests}`);
  }
});

test('whoever sits down is seen, wherever their seat is', () => {
  for (let seat = 1; seat < SEATS.length; seat += 1) {
    const [without, seated] = [party.slice(0, seat), party.slice(0, seat + 1)].map((looks) => headOf(setUpParty(looks)({ tick: 5 }), seat));
    assert.ok(difference(without, seated) > 200, `seat ${seat}`);
  }
  // Nobody is asked to sit on somebody else.
  assert.equal(new Set(SEATS.map(({ x, isBehind }) => `${x} ${isBehind}`)).size, SEATS.length);
});

test('a toast is raised by one or by all, then everything is as it was', () => {
  const inn = setUpParty(party);
  const quiet = inn({ tick: 60 });
  const [one, all] = [inn({ tick: 60, sinceToast: 10, toasting: 2 }), inn({ tick: 60, sinceToast: 10 })];
  assert.equal(difference(headOf(one, 3), headOf(quiet, 3)), 0);
  assert.ok(difference(headOf(one, 2), headOf(quiet, 2)) > 0);
  assert.ok(difference(all, quiet) > difference(one, quiet) * 3);
  assert.equal(difference(inn({ tick: 60, sinceToast: TOAST_FOR + 6 }), quiet), 0);
});

test('every place is whole, whoever comes, and moves', () => {
  for (const place of ['inn', 'snow', 'bivouac', 'village', 'dungeon', 'peak', 'baths', 'totality'] satisfies PlaceName[]) {
    for (const guests of [2, 5, 9]) {
      const scene = setUpParty(party.slice(0, guests), place);
      for (const tick of [0, 37, 96]) assert.ok(scene({ tick, cat: STRAY }).pixels.every(Boolean), `${place} ${guests} ${tick}`);
      assert.ok(difference(scene({ tick: 20 }), scene({ tick: 23 })) > 10, place);
    }
  }
});

test('each place looks like no other, and where there is danger nobody holds a mug', () => {
  const pictures = (['inn', 'snow', 'bivouac', 'village', 'dungeon', 'peak', 'baths', 'totality'] as const).map((place) => setUpParty(party.slice(0, 2), place)({ tick: 5 }));
  pictures.forEach((one, index) => pictures.slice(index + 1).forEach((other) => assert.ok(difference(one, other) > 9000)));
  const armed = setUpParty([readLook({ avatar_weapon: 'sword_one' })], 'dungeon')({ tick: 5 });
  assert.ok(difference(armed, setUpParty([readLook({ avatar_weapon: 'none' })], 'dungeon')({ tick: 5 })) > 20);
});
