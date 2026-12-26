import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { FoeName } from './cast';
import {
  advance, createRace, DICE_PER_REROLL, difficultyOf, LEAD, metresOf, PLACE, placeAt, press, release, settle, speedOf, type Race,
} from './engine';
import { BIOMES } from './scenery';

const WIDE = 240;
const NARROW = 190;
const FRAME = 1 / 60;

const play = (race: Race, seconds: number, eachFrame: (race: Race) => void = () => {}) => {
  for (let time = 0; time < seconds && race.phase === 'running'; time += FRAME) {
    eachFrame(race);
    advance(race, FRAME);
  }
};

/** Jumps over what stands on the ground, neither early nor late, and leaves alone what flies. */
function pilot(race: Race) {
  const runner = race.distance + race.runnerAt;
  const speed = speedOf(race);
  const next = race.foes.find(({
    at, width, altitude, isCleared,
  }) => !altitude && !isCleared && at + width > runner);
  if (next && race.height <= 0 && next.at - runner < speed * 0.16) press(race);
  if (race.climb < 0) release(race);
}

test('without a jump, the first foe is touched, and everything stops for the dice', () => {
  const race = createRace(WIDE, 1);
  play(race, 20);
  assert.equal(race.phase, 'rolling');
  assert.ok(race.touched);
  const { distance } = race;
  advance(race, 0.1);
  assert.equal(race.distance, distance);
});

test('every course can be run without a scratch, on any screen, up to the top speed', () => {
  for (const width of [WIDE, NARROW]) {
    for (let seed = 1; seed <= 25; seed += 1) {
      const race = createRace(width, seed);
      play(race, 110, pilot);
      assert.equal(race.phase, 'running', `${width} ${seed} ${race.touched?.name} ${metresOf(race)} m`);
      assert.ok(metresOf(race) > 1100, `${metresOf(race)}`);
    }
  }
});

test('a course crosses the five places, meets everyone in them, and starts over', () => {
  const met = new Set<FoeName>();
  const places = new Set<number>();
  for (let seed = 1; seed <= 6; seed += 1) {
    play(createRace(WIDE, seed), 110, (race) => {
      pilot(race);
      race.foes.forEach(({ name }) => met.add(name));
      places.add(placeAt(metresOf(race)));
    });
  }
  assert.equal(met.size, 20);
  assert.equal(places.size, BIOMES.length);
  assert.equal(placeAt(PLACE * BIOMES.length + 5), 0);
});

test('the foes come thicker and thicker, and the lucky dice stay rare', () => {
  /** Between two distances: how many foes, and for how long. */
  const early = {
    from: 60, to: 360, foes: new Set<unknown>(), seconds: 0,
  };
  const late = {
    from: 1000, to: 1300, foes: new Set<unknown>(), seconds: 0,
  };
  const dice = new Set<unknown>();
  let metres = 0;
  for (let seed = 1; seed <= 12; seed += 1) {
    const race = createRace(WIDE, seed);
    play(race, 100, () => {
      pilot(race);
      [early, late].filter(({ from, to }) => metresOf(race) >= from && metresOf(race) < to).forEach((stretch) => {
        Object.assign(stretch, { seconds: stretch.seconds + FRAME });
        race.foes.filter(({ at }) => at >= stretch.from * 10 && at < stretch.to * 10).forEach((foe) => stretch.foes.add(foe));
      });
      race.pickups.forEach((pickup) => dice.add(pickup));
    });
    metres += metresOf(race);
  }
  const [slow, fast] = [early, late].map(({ foes, seconds }) => foes.size / seconds);
  assert.ok(fast > slow * 1.6, `${slow.toFixed(2)} foes a second, then ${fast.toFixed(2)}`);
  const apart = metres / dice.size;
  assert.ok(apart > 110 && apart < 190, `a die every ${Math.round(apart)} m`);
});

test('the same seed gives the same course, another one does not', () => {
  const foes = (seed: number) => {
    const race = createRace(WIDE, seed);
    const names: string[] = [];
    play(race, 30, () => { pilot(race); race.foes.forEach(({ id, name, at }) => { names[id] = `${name} ${Math.round(at)}`; }); });
    return names.join();
  };
  assert.equal(foes(7), foes(7));
  assert.notEqual(foes(7), foes(8));
});

test('holding the key jumps higher than a tap, and a jump asked too soon waits for the ground', () => {
  const highest = (held: number) => {
    const race = createRace(WIDE, 1);
    press(race);
    let top = 0;
    for (let time = 0; time < 0.7; time += FRAME) {
      if (time >= held && race.isHeld) release(race);
      advance(race, FRAME);
      top = Math.max(top, race.height);
    }
    return top;
  };
  assert.ok(highest(0.4) > 33 && highest(0.4) < 40, `${highest(0.4)}`);
  assert.ok(highest(0.03) < 20, `${highest(0.03)}`);

  const race = createRace(WIDE, 1);
  press(race);
  while (race.climb > -240) advance(race, FRAME);
  press(race);
  const landing = race.time;
  while (race.time < landing + 0.2 && race.climb < 200) advance(race, FRAME);
  assert.ok(race.climb >= 200, 'it leaps again as it lands');
});

const touch = (seed = 1) => {
  const race = createRace(WIDE, seed);
  play(race, 20);
  return race;
};

test('a roll that is passed lets the runner go on, untouchable for a while, and the next one is harder', () => {
  const race = touch();
  assert.equal(difficultyOf(race), 10);
  settle(race, 'saved');
  assert.equal(race.phase, 'running');
  assert.ok(race.height > 0);
  assert.equal(difficultyOf(race), 12);
  play(race, 1);
  assert.equal(race.phase, 'running');
});

test('a natural 20 leaves the big die behind: meanwhile nothing asks for a roll', () => {
  const race = touch();
  settle(race, 'triumph');
  play(race, LEAD - 0.5);
  assert.equal(race.phase, 'running');
  play(race, 20);
  assert.equal(race.phase, 'rolling');
});

test('a failure ends the race, whatever is pressed afterwards', () => {
  const race = touch();
  settle(race, 'caught');
  const { distance, time } = race;
  press(race);
  settle(race, 'saved');
  advance(race, 0.1);
  assert.deepEqual([race.phase, race.distance], ['fallen', distance]);
  assert.ok(race.time > time);
});

test('three dice picked up are worth a second chance', () => {
  const race = createRace(WIDE, 1);
  race.pickups = Array.from({ length: DICE_PER_REROLL }, (_, index) => ({ at: race.runnerAt + 10 + index * 14, altitude: 16, isTaken: false }));
  play(race, 1);
  assert.deepEqual([race.dice, race.rerolls], [0, 1]);
});

test('a second lasts a second, whatever the screen', () => {
  for (const hertz of [60, 75, 90, 120, 144, 165, 240]) {
    const race = createRace(WIDE, 1);
    for (let picture = 0; picture < hertz; picture += 1) advance(race, 1 / hertz);
    assert.ok(Math.abs(race.time - 1) < 0.01, `${hertz} Hz: ${race.time}`);
  }
});
