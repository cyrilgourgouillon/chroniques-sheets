import assert from 'node:assert/strict';
import test from 'node:test';
import { createThrowPath, positionOnAxis } from './throwPath';

test('starts from each of the four edges and converges on the target after bouncing', () => {
  const target = [0.46, 0.55];
  const starts = [];
  for (let edge = 0; edge < 4; edge += 1) {
    const { x, y } = createThrowPath(Uint32Array.of(edge, 0x80000000, 0x40000000, 0));
    starts.push([positionOnAxis(x, target[0], 0), positionOnAxis(y, target[1], 0)]);

    [x, y].forEach((axis, index) => {
      const end = axis.direction === 1 ? target[index] : 1 - target[index];
      const impact = (1 - axis.start) / (2 - axis.start - end);
      assert.ok(impact > 0 && impact < 1);
      const rail = axis.direction === 1 ? 1 : 0;
      assert.ok(Math.abs(positionOnAxis(axis, target[index], impact) - rail) < 1e-12);
      assert.ok(Math.abs(positionOnAxis(axis, target[index], 1) - target[index]) < 1e-12);
    });
  }

  assert.ok(starts[0][0] < 0.1 && starts[0][1] === 0.5);
  assert.ok(starts[1][0] > 0.9 && starts[1][1] === 0.5);
  assert.ok(starts[2][1] < 0.1 && starts[2][0] === 0.5);
  assert.ok(starts[3][1] > 0.9 && starts[3][0] === 0.5);
});
