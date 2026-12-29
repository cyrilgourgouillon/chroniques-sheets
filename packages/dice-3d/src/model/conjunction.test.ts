import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isNoDie } from '@chroniques/dice-core';
import {
  attractionAfter, conjunctionOf, HOLD_SECONDS, moonOf, setOmens, showsConjunction,
} from './conjunction';
import { gemOfDie, pairedOff } from './diceSets';

const d20 = (value: number, dropped = false) => ({ sides: 20, value, dropped });

test('a 1 and a 20 only meet when one of them is discarded', () => {
  assert.deepEqual(conjunctionOf([d20(1, true), d20(20)]), [0, 1]);
  assert.deepEqual(conjunctionOf([{ sides: 4, value: 2, dropped: false }, d20(20, true), d20(1)]), [1, 2]);
  // The one that counts comes last, wherever it fell: with an advantage the 20, with a disadvantage the 1.
  assert.deepEqual(conjunctionOf([d20(20), d20(1, true)]), [1, 0]);
  assert.deepEqual(conjunctionOf([d20(1), d20(20, true)]), [1, 0]);
  assert.equal(conjunctionOf([d20(1), d20(20)]), null);
  assert.equal(conjunctionOf([d20(1)]), null);
  assert.equal(conjunctionOf([d20(2, true), d20(20)]), null);
});

test('the sky stops for its own dice each time, and for the others only the first time', () => {
  const dice = [d20(1, true), d20(20)];
  const [sheet, free] = [{ dice, request: { fromSheet: true } }, { dice, request: {} }];
  assert.deepEqual([showsConjunction(sheet, 'eclipse'), showsConjunction(free, 'eclipse'), showsConjunction(sheet, 'ember')], [true, true, false]);
  setOmens({ isAwaited: true });
  assert.deepEqual([showsConjunction(sheet, 'ember'), showsConjunction(free, 'ember')], [true, false]);
  assert.equal(showsConjunction({ dice: [d20(7, true), d20(20)], request: { fromSheet: true } }, 'eclipse'), false);
  setOmens({ isAwaited: false });
});

test('two dice held still take their time, and nothing shows at first', () => {
  assert.deepEqual([attractionAfter(0), attractionAfter(2.9), attractionAfter(HOLD_SECONDS), attractionAfter(60)], [0, 0, 1, 1]);
  assert.ok(attractionAfter(8) > 0 && attractionAfter(8) < attractionAfter(12));
});

test('an advantage brings the moon next to the sun', () => {
  const twins = (set: 'eclipse' | 'ember', ...sides: number[]) => pairedOff(set, sides.map((count) => ({ sides: count }))).map(({ isSecond }) => isSecond === true);
  assert.deepEqual(twins('eclipse', 20), [false]);
  assert.deepEqual(twins('eclipse', 20, 20, 8), [false, true, false]);
  assert.deepEqual(twins('eclipse', 20, 20, 20), [false, false, false]);
  assert.deepEqual(twins('eclipse', 20, 20, 20, 20), [false, true, false, true]);
  assert.deepEqual(twins('ember', 20, 20), [false, false]);
  // When they are to meet, the one that counts is the moon.
  const met = (front: number) => pairedOff('eclipse', [{ sides: 6 }, { sides: 20 }, { sides: 20 }], front).map(({ isSecond }) => isSecond === true);
  assert.deepEqual([met(1), met(2)], [[false, true, false], [false, false, true]]);
  // The sun is the sun, whatever the theme.
  assert.deepEqual([0, 145, 218].map((hue) => gemOfDie('eclipse', 20, hue).inside), ['star', 'star', 'star']);
  assert.deepEqual(gemOfDie('eclipse', 20, 0), gemOfDie('eclipse', 20, 218));
  assert.equal(gemOfDie('eclipse', 20, 0, true).skin, 'moon');
});

test('around the sun, each die is another planet, and one of them is the full moon', () => {
  const planets = [4, 6, 8, 10, 12].map((sides) => gemOfDie('eclipse', sides, 0));
  assert.equal(new Set(planets.map(({ ramp }) => ramp.join())).size, 5);
  // Far enough from each other for a colour to be enough to tell them apart.
  const hues = planets.slice(0, 4).map(({ hue }) => hue).sort((one, other) => one - other);
  assert.ok(hues.every((hue, index) => !index || hue - hues[index - 1] >= 20), String(hues));
  assert.deepEqual([planets[4].skin, planets[4].phase], ['moon', 1]);
});

test('a die without a face, or no die at all, is told from a formula that is only wrong', () => {
  for (const formula of ['d0', 'D0', '1d0', ' 0d20 ', '0 d 6', '0d0', 'd00']) assert.equal(isNoDie(formula), true, formula);
  for (const formula of ['d20', '10d6', 'd10', '1d20+0', 'd', '0', 'd-0', '20d', '100']) assert.equal(isNoDie(formula), false, formula);
});

test('a d20 that has something to say is the sun, whichever came first', () => {
  const moon = (...dice: Parameters<typeof moonOf>[0]) => pairedOff('eclipse', dice, moonOf(dice)).findIndex(({ isSecond }) => isSecond);
  assert.deepEqual([moon(d20(20), d20(7, true)), moon(d20(7, true), d20(20)), moon(d20(14, true), d20(1))], [1, 0, 0]);
  assert.equal(moonOf([d20(20)]), undefined);
});
