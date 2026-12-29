import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  checkRequest, expressionRequest, performRoll, withReroll, withSecondD20, type ForgottenMode, type RollRequest,
} from '@/features/dice/model';
import { parseSheet } from '@/shared/sheet/model';
import {
  abilitiesOf, alignmentOf, droughtChance, fairnessOf, favouriteDay, luckOf, pileOf, playerLevel, shareUnder, streakOdds,
} from './player';
import { averageOf, possessionsOf } from './possessions';
import {
  emptyTally, normalizeTally, withRoll, type Tally,
} from './tally';

/** A Thursday, in the afternoon. */
const NOON = new Date(2026, 11, 24, 15).getTime();
const HOUR = 60 * 60 * 1000;

/** Adds a roll whose dice fall on these faces, in order. */
function after(tally: Tally, request: RollRequest | null, faces: readonly number[], now = NOON) {
  assert.ok(request);
  const { random } = Math;
  const left = [...faces];
  const sides = request.expression.groups.flatMap((group) => Array.from({ length: Math.max(group.count, request.mode && request.mode !== 'normal' && group.sides === 20 ? 2 : 1) }, () => group.sides));
  Math.random = () => ((left.shift() ?? 1) - 0.5) / (sides.shift() ?? 20);
  try {
    return withRoll(tally, performRoll(request), now);
  } finally {
    Math.random = random;
  }
}
const check = (mode?: 'avantage' | 'desavantage') => checkRequest('Essai', 0, mode);

test('counts every die, those that are discarded included, and only the 20s that count', () => {
  let tally = after(emptyTally(NOON), check(), [20]);
  tally = after(tally, check('desavantage'), [20, 7]);
  tally = after(tally, expressionRequest('2d6+1d8+3'), [6, 1, 5]);
  assert.deepEqual([tally.rolls, tally.diceCount, tally.dicePoints], [3, 6, 59]);
  assert.deepEqual([tally.faces[19], tally.faces[6], tally.triumphs], [2, 1, 1]);
  assert.deepEqual([tally.dice[6], tally.dice[8], tally.dice[20]], [[2, 7], [1, 5], [3, 47]]);
  assert.deepEqual([tally.mostDice, tally.highest], [3, 20]);
});

test('tells what an advantage saved, and what a disadvantage spoiled', () => {
  const counted = (mode: 'avantage' | 'desavantage', ...faces: number[]) => {
    const tally = after(emptyTally(NOON), check(mode), faces);
    return Object.fromEntries((['advantages', 'disadvantages', 'pointsGained', 'pointsLost', 'onesErased', 'twentiesLost', 'rescues', 'tragedies', 'twins', 'doubleOnes', 'doubleTwenties'] as const).filter((mark) => tally[mark]).map((mark) => [mark, tally[mark]]));
  };
  assert.deepEqual(counted('avantage', 1, 20), {
    advantages: 1, pointsGained: 9.5, onesErased: 1, rescues: 1,
  });
  assert.deepEqual(counted('desavantage', 20, 1), {
    disadvantages: 1, pointsLost: 9.5, twentiesLost: 1, tragedies: 1,
  });
  // The same dice, but the good one is kept: nothing was spoiled.
  assert.deepEqual(counted('avantage', 20, 12), { advantages: 1, pointsGained: 4 });
  assert.deepEqual(counted('avantage', 1, 1), { advantages: 1, twins: 1, doubleOnes: 1 });
  assert.deepEqual(counted('desavantage', 20, 20), { disadvantages: 1, twins: 1, doubleTwenties: 1 });
  // Typed by hand, it is an advantage all the same. Two d20 that add up are not.
  assert.equal(after(emptyTally(NOON), expressionRequest('2d20kh1'), [1, 20]).rescues, 1);
  assert.equal(after(emptyTally(NOON), expressionRequest('2d20'), [1, 20]).advantages, 0);
});

test('an advantage remembered too late counts as one, in a single roll', () => {
  const { random } = Math;
  const late = (mode: ForgottenMode, first: number, second: number) => {
    const faces = [first, second];
    Math.random = () => (faces.shift()! - 0.5) / 20;
    try {
      const roll = performRoll(check());
      return withRoll(withRoll(emptyTally(NOON), roll, NOON), withSecondD20(roll, mode), NOON);
    } finally {
      Math.random = random;
    }
  };
  // Whatever the order of the dice, the count is that of a roll made with advantage from the start.
  for (const [mode, first, second] of [['avantage', 1, 20], ['avantage', 9, 4], ['desavantage', 20, 6], ['desavantage', 5, 1]] as const) {
    const [asked, remembered] = [after(emptyTally(NOON), check(mode), [first, second]), late(mode, first, second)];
    const apart = {
      highest: 0, longestStreak: 0, longestDrought: 0, mostDice: 0,
    };
    assert.deepEqual({ ...remembered, ...apart }, { ...asked, ...apart }, `${mode} ${first} ${second}`);
  }
});

test('a die thrown again is one more die, in the same roll', () => {
  const { random } = Math;
  const [first, second] = [after(emptyTally(NOON), check('avantage'), [1, 1]), after(emptyTally(NOON), check('avantage'), [20, 1])];
  const faces = [1, 1, 20];
  Math.random = () => (faces.shift()! - 0.5) / 20;
  try {
    const roll = performRoll(check('avantage'));
    const tally = withRoll(withRoll(emptyTally(NOON), roll, NOON), withReroll(roll, 0), NOON);
    // What the pair has become, as if it had fallen so at once.
    for (const mark of ['rolls', 'advantages', 'pointsGained', 'onesErased', 'rescues', 'doubleOnes', 'twins', 'triumphs', 'failures', 'd20Total'] as const) assert.equal(tally[mark], second[mark], mark);
    assert.deepEqual([first.doubleOnes, tally.diceCount, tally.faces[0], tally.faces[19]], [1, 3, 2, 1]);
  } finally {
    Math.random = random;
  }
});

test('remembers the longest wait for a 20, and the longest run of them', () => {
  const tally = [3, 20, 20, 5, 9, 12, 20, 2].reduce((sum, face) => after(sum, check(), [face]), emptyTally(NOON));
  assert.deepEqual([tally.longestDrought, tally.drought, tally.longestStreak, tally.streak], [3, 1, 2, 0]);
  assert.equal(streakOdds(2), 400);
  assert.ok(Math.abs(droughtChance(14) - 0.4877) < 0.001);
});

test('knows the days of play, and the games that go on past midnight', () => {
  const evening = after(after(emptyTally(NOON), check(), [4]), check(), [4], NOON + 5 * HOUR);
  assert.deepEqual([evening.days, evening.afterMidnight, favouriteDay(evening)], [1, 0, 4]);
  const night = after(evening, check(), [4], NOON + 11 * HOUR);
  assert.deepEqual([night.days, night.afterMidnight, night.week[5]], [2, 1, 1]);
  assert.equal(favouriteDay(emptyTally(NOON)), null);
});

test('whatever is stored, everything is a number and nothing is missing', () => {
  assert.equal(normalizeTally(null), null);
  assert.equal(normalizeTally({ rolls: 4 }), null);
  const tally = normalizeTally({
    since: NOON, rolls: 4, triumphs: 'plein', faces: [1, 'x', -3], dice: { 6: [2, 7], 20: 'non' }, bestHit: { total: 12 },
  })!;
  assert.deepEqual([tally.rolls, tally.triumphs, tally.faces.length, tally.faces.slice(0, 3), tally.dice[6], tally.dice[20], tally.bestHit], [4, 0, 20, [1, 0, 0], [2, 7], [0, 0], null]);
  // What was counted comes back as it was.
  const counted = after(emptyTally(NOON), check('avantage'), [1, 20]);
  assert.deepEqual(normalizeTally(JSON.parse(JSON.stringify(counted))), counted);
});

test('only speaks of luck once there are enough dice, and of loaded ones when they are', () => {
  const faces = (each: (face: number) => number) => ({ faces: Array.from({ length: 20 }, (_, index) => each(index + 1)) });
  assert.deepEqual(luckOf(faces(() => 0)), { count: 0, average: null, share: null });
  assert.equal(luckOf(faces((face) => Number(face <= 19))).share, null);
  assert.ok(Math.abs(luckOf(faces(() => 10)).share! - 0.5) < 0.001);
  assert.ok(luckOf(faces((face) => (face > 10 ? 12 : 8))).share! > 0.95);
  assert.equal(fairnessOf(faces(() => 4)), null);
  assert.deepEqual([fairnessOf(faces(() => 10))!.distance, fairnessOf(faces(() => 10))!.isSuspect], [0, false]);
  assert.equal(fairnessOf(faces((face) => (face === 20 ? 60 : 10)))!.isSuspect, true);
  // Known values of the normal law, and of the khi-two with 19 degrees of freedom.
  assert.ok(Math.abs(shareUnder(1.96) - 0.975) < 0.0005 && Math.abs(shareUnder(-1) - 0.1587) < 0.0005);
});

test('the player goes up as a character does, and piles their dice', () => {
  assert.deepEqual(playerLevel({ diceCount: 0 }), {
    experience: 0, level: 1, from: 0, next: 300,
  });
  assert.deepEqual(playerLevel({ diceCount: 90 }), {
    experience: 900, level: 3, from: 900, next: 2700,
  });
  assert.deepEqual([playerLevel({ diceCount: 40000 }).level, playerLevel({ diceCount: 40000 }).next], [20, null]);
  assert.deepEqual([2, 5, 8, 90, 1546].map((diceCount) => pileOf({ diceCount }).key), ['pileThumb', 'pilePotion', 'pileMug', 'pileHuman', 'pileWatchtower']);
});

test('who has done nothing is as plain as can be, and nobody goes past 20', () => {
  const nobody = { handThrows: 0, commands: 0, nights: 0 };
  assert.deepEqual(abilitiesOf(emptyTally(NOON), nobody).map(({ score }) => score), [8, 8, 8, 8, 8, 10]);
  const veteran = { ...emptyTally(NOON), bestHit: { total: 900, source: 'Météores' }, damageTaken: 1e6 };
  assert.ok(abilitiesOf(veteran, { handThrows: 1e6, commands: 1e6, nights: 1e6 }).every(({ score }) => score >= 8 && score <= 20));
  assert.equal(alignmentOf(emptyTally(NOON)), 'trueNeutral');
  const lucky = Array.from({ length: 20 }, (_, index) => (index > 9 ? 12 : 8));
  assert.equal(alignmentOf({ faces: lucky, rolls: 200, afterMidnight: 80 }), 'chaoticLucky');
  assert.equal(alignmentOf({ faces: [...lucky].reverse(), rolls: 200, afterMidnight: 0 }), 'lawfulUnlucky');
});

test('counts what a character carries, knows and has written', () => {
  const data = parseSheet(readFileSync('docs/exemple-personnage.json', 'utf8'));
  const own = possessionsOf(data);
  assert.deepEqual([own.weapons, own.bestWeapon, own.spells, own.cantrips, own.skills], [4, { label: 'Rapière', average: 6.5 }, 16, 4, { known: 8, total: 18 }]);
  assert.deepEqual([own.bestSkill.labelKey, own.bestSkill.bonus], ['persuasion', 10]);
  assert.ok(own.words > 500 && own.items > own.weapons);
  // An empty sheet has no weapon, and nothing is better than nothing.
  assert.deepEqual([possessionsOf({}).weapons, possessionsOf({}).bestWeapon, possessionsOf({}).words], [0, null, 0]);
  assert.deepEqual([averageOf('2d6+3'), averageOf('d20'), averageOf('')], [10, 10.5, null]);
});
