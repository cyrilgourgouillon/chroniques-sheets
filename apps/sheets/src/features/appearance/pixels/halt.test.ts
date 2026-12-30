import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PixelGrid } from '@chroniques/common/pixels';
import { RACES } from '@chroniques/portrait';
import { readLook } from '../avatarLook';
import { setUpCamp } from './camp';
import { CURLS_UP, STRAY } from './cat';
import { BITES, setUpHalt } from './halt';
import {
  bedOf, DAY_SIGHTS, friendOf, NIGHT_SIGHTS, REST_PER_SIGHT, sightOf,
} from './sights';

const difference = (one: PixelGrid, other: PixelGrid) => one.pixels.filter((pixel, index) => String(pixel) !== String(other.pixels[index])).length;
/** The napkin, where the bread waits. */
const breadOf = (picture: PixelGrid) => picture.crop(29, 47, 14, 6);
const STILL_AT = 52;

test('every species has a meal in the open air, without a hole in the day', () => {
  for (const { value } of RACES) {
    const halt = setUpHalt(readLook({ avatar_race: value }));
    for (const since of [0, 4, 9, 20]) {
      const picture = halt({
        tick: 30, bites: 1, since, cat: STRAY,
      });
      assert.deepEqual([picture.width, picture.height], [132, 64]);
      assert.ok(picture.pixels.every(Boolean), value);
    }
  }
});

test('each bite leaves less bread, and a new loaf follows the last crumb', () => {
  const halt = setUpHalt(readLook({}));
  const after = (bites: number) => breadOf(halt({ tick: 1, bites }));
  const loaves = Array.from({ length: BITES + 1 }, (_, bites) => after(bites));
  loaves.slice(1).forEach((loaf, index) => assert.ok(difference(loaf, loaves[index]) > 3, `${index}`));
  assert.equal(difference(after(BITES + 1), after(1)), 0);
  // The bread is in the hand while it is eaten.
  assert.equal(difference(breadOf(halt({ tick: 1, bites: 1, since: 4 })), after(BITES)), 0);
});

test('what a rest rarely shows is in the picture, even for who asked for a still one', () => {
  const look = readLook({});
  const [halt, camp] = [setUpHalt(look), setUpCamp(look)];
  for (const sight of DAY_SIGHTS) assert.ok(difference(halt({ tick: STILL_AT, bites: 0 }), halt({ tick: STILL_AT, bites: 0, sight })) > 10, sight);
  for (const sight of NIGHT_SIGHTS) {
    const seen = camp({ tick: CURLS_UP, asleep: true, sight });
    assert.ok(seen.pixels.every(Boolean), sight);
    assert.ok(difference(camp({ tick: CURLS_UP, asleep: true }), seen) > 10, sight);
  }
});

test('a cat still shy watches from closer and closer, then lets itself be seen', () => {
  const camp = setUpCamp(readLook({}));
  const seen = (watcher: number) => {
    const [without, watched] = [camp({ tick: 20, asleep: true }), camp({ tick: 20, asleep: true, watcher })];
    return watched.pixels.flatMap((pixel, index) => (String(pixel) === String(without.pixels[index]) ? [] : [index % watched.width]));
  };
  const [far, near, close] = [seen(0.1), seen(0.6), seen(1)];
  assert.deepEqual([far.length, near.length], [4, 4]);
  assert.ok(Math.min(...near) < Math.min(...far));
  assert.ok(close.length > 100);
});

test('far away, its eyes come and go; once in sight, it only shuts them', () => {
  const camp = setUpCamp(readLook({}));
  const pixelsAt = (watcher: number) => Array.from({ length: 96 }, (_, tick) => difference(camp({ tick, asleep: true }), camp({ tick, asleep: true, watcher })));
  assert.ok(pixelsAt(0.5).includes(0));
  const seen = pixelsAt(1);
  assert.ok(Math.min(...seen) > 100, `${Math.min(...seen)} pixels`);
  // The eyelids drop: a few pixels change, on the head alone.
  const at = (tick: number) => camp({ tick, asleep: true, watcher: 1 }).crop(115, 38, 13, 10);
  const blink = difference(at(30), at(34));
  assert.ok(blink > 0 && blink < 12, `${blink} pixels`);
});

test('the same moment always shows the same sky, and one rest out of a few has something to tell', () => {
  const moments = Array.from({ length: 6000 }, (_, index) => `long|Isolde|38|5d8|${index}`);
  const drawn = moments.map((moment) => sightOf(NIGHT_SIGHTS, moment));
  assert.deepEqual(moments.map((moment) => sightOf(NIGHT_SIGHTS, moment)), drawn);
  const expected = moments.length / REST_PER_SIGHT / NIGHT_SIGHTS.length;
  for (const sight of NIGHT_SIGHTS) {
    const count = drawn.filter((one) => one === sight).length;
    assert.ok(Math.abs(count - expected) < expected * 0.25, `${sight} ${count} / ${Math.round(expected)}`);
  }
  // One night does not call for the same the next one.
  const inARow = drawn.filter((sight, index) => sight && drawn[index + 1]).length;
  assert.ok(inARow < (moments.length / REST_PER_SIGHT ** 2) * 1.6, `${inARow}`);
});

test('what nobody has seen yet comes first, then anything may come back', () => {
  const [first, ...others] = NIGHT_SIGHTS;
  const moments = Array.from({ length: 400 }, (_, night) => `Isolde|31|3|900|${night}`);
  const seen = (isKnown: (sight: string) => boolean) => new Set(moments.map((moment) => sightOf(NIGHT_SIGHTS, moment, isKnown)).filter(Boolean));
  assert.deepEqual([...seen((sight) => sight !== first)], [first]);
  assert.deepEqual([...seen((sight) => sight === first)].sort(), [...others].sort());
  assert.equal(seen(() => true).size, NIGHT_SIGHTS.length);
});

test('the cat most often sleeps by the fire, and hardly ever on a head', () => {
  const beds = Array.from({ length: 600 }, (_, night) => bedOf(`Isolde|31|3|900|${night}`));
  const [fire, blanket, head] = (['fire', 'blanket', 'head'] as const).map((bed) => beds.filter((own) => own === bed).length / beds.length);
  assert.ok(fire > blanket && blanket > head && head > 0.05, `${fire} ${blanket} ${head}`);
  assert.equal(bedOf('Isolde|31'), bedOf('Isolde|31'));
});

test('a friend makes the rest wider, and hides nothing of what it shows', () => {
  const look = readLook({});
  for (const { value } of RACES) {
    const friend = readLook({ avatar_race: value });
    const [halt, camp] = [setUpHalt(look, friend), setUpCamp(look, friend)];
    const [day, night] = [halt({ tick: STILL_AT, bites: 1, cat: STRAY }), camp({ tick: CURLS_UP, asleep: true, cat: 'fire' })];
    for (const picture of [day, night]) {
      assert.deepEqual([picture.width, picture.height], [198, 64]);
      assert.ok(picture.pixels.every(Boolean), value);
    }
  }
  const [halt, camp] = [setUpHalt(look, look), setUpCamp(look, look)];
  for (const sight of DAY_SIGHTS) assert.ok(difference(halt({ tick: STILL_AT, bites: 0 }), halt({ tick: STILL_AT, bites: 0, sight })) > 10, sight);
  for (const sight of NIGHT_SIGHTS) assert.ok(difference(camp({ tick: CURLS_UP, asleep: true }), camp({ tick: CURLS_UP, asleep: true, sight })) > 10, sight);
});

test('each friend comes along in turn, and nobody when there is none', () => {
  const friends = ['Brok', 'Hesper', 'Sylve'];
  const came = Array.from({ length: 300 }, (_, night) => friendOf(friends, `long|Isolde|38|5d8|${night}`));
  for (const friend of friends) assert.ok(came.filter((one) => one === friend).length > 60, friend);
  assert.equal(friendOf(friends, 'long|Isolde'), friendOf(friends, 'long|Isolde'));
  assert.equal(friendOf([], 'long|Isolde'), null);
});
