import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shockOf } from './crown';

const BLOW = { at: 1.3, reach: 15, lasts: 0.95 };

test('the blow leaves when the sun goes out, slows down on its way and leaves nothing behind', () => {
  assert.deepEqual([0, BLOW.at, BLOW.at + BLOW.lasts, 9].map((seconds) => shockOf(seconds, BLOW)), [[0, 0], [0, 0], [0, 0], [0, 0]]);
  const steps = Array.from({ length: 19 }, (_, step) => shockOf(BLOW.at + (step + 1) * 0.0475, BLOW));
  assert.ok(steps.every(([away, strength], step) => step === 0 || (away > steps[step - 1][0] && strength < steps[step - 1][1])));
  const goes = steps.map(([away], step) => away - (steps[step - 1]?.[0] ?? 0));
  assert.ok(goes.every((far, step) => step === 0 || far < goes[step - 1]));
  // It is past the edge of a wide view before anybody could count to one.
  assert.ok(shockOf(BLOW.at + 0.5, BLOW)[0] > 12);
});
