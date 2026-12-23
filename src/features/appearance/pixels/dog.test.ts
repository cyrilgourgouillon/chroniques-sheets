import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawDog } from './dog';
import type { PixelGrid } from './PixelGrid';

const columnsThatDiffer = (one: PixelGrid, other: PixelGrid) => [...new Set(one.pixels.flatMap((pixel, place) => (String(pixel) === String(other.pixels[place]) ? [] : [place % one.width])))];

test('every pose of the dog fits in the same box, its feet on the ground', () => {
  const poses = Object.values(drawDog()).flat();
  poses.forEach(({ width, height, pixels }) => {
    assert.deepEqual([width, height], [poses[0].width, poses[0].height]);
    assert.ok(pixels.slice(-width).some(Boolean), 'it floats');
  });
});

test('once it sits, only its tail moves', () => {
  const { sitting, blinking, pleased } = drawDog();
  [sitting, blinking, pleased].forEach(([one, other]) => {
    const moving = columnsThatDiffer(one, other);
    assert.ok(moving.length > 0 && Math.min(...moving) > 14, `columns ${moving.join(' ')}`);
  });
});
