import assert from 'node:assert/strict';
import { test } from 'node:test';
import { growIvy, IVY } from './ivy';

test('the ivy is always the same one, and none of it is cut where a quarter of the page meets the next', () => {
  const { stems, growths } = growIvy();
  assert.deepEqual(growIvy(), { stems, growths });
  // Stems, then what they bear, with the ink around them.
  const reaches = [...stems.flatMap(({ points, wide }) => points.map(([x, y]) => [x, y, wide / 2 + 0.03])), ...growths.map(({ at: [x, y], size }) => [x, y, size * 1.05])];
  reaches.forEach(([x, y, size]) => assert.ok(Math.min(x, y) - size > 0 && Math.max(x, y) + size < IVY, `${x.toFixed(2)} ${y.toFixed(2)}`));
});

test('nothing grows before the stem that bears it, and all of it is there by the end', () => {
  const { stems, growths } = growIvy();
  const [first] = stems;
  assert.ok([...stems.map(({ from }) => from), ...growths.map(({ when }) => when)].every((when) => when >= first.from));
  // What opens takes a little longer than its beginning.
  assert.ok(growths.every(({ when }) => when + 0.075 <= 1) && stems.every(({ from, to }) => from < to && to <= 1));
});
