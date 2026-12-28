import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DieShape, dieShapeOf } from './index';

test('the public shape component renders percentile dice as d10s and falls back to a d20', () => {
  assert.equal(dieShapeOf(100), 10);
  assert.equal(dieShapeOf(3), 20);
  assert.deepEqual(DieShape({ sides: 100 }), DieShape({ sides: 10 }));
});
