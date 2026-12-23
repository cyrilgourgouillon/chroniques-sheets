import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { readLook } from '@/features/appearance/avatarLook';
import { FOE_PICTURES } from './cast';
import { CHALLENGES, outcomeOf, testOf } from './challenges';
import { FLAT, RUNNER, drawRunner } from './runner';
import {
  ARCH, BIOMES, GROUND, TILE, VIEW_HEIGHT,
} from './scenery';

const rowsThatDiffer = (one: PixelGrid, other: PixelGrid) => {
  assert.deepEqual([one.width, one.height], [other.width, other.height]);
  const rows = new Set<number>();
  one.pixels.forEach((pixel, index) => { if (String(pixel) !== String(other.pixels[index])) rows.add(Math.floor(index / one.width)); });
  return [...rows];
};

test('the runner lifts one foot, then the other, and nothing else moves', () => {
  const { run, jump, flat } = drawRunner(readLook({ classe: 'Barde', race: 'Tieffelin' }));
  const moving = rowsThatDiffer(run[0], run[1]);
  assert.ok(moving.length > 0);
  assert.ok(Math.min(...moving) > RUNNER.height * 0.7, `rows ${Math.min(...moving)}`);
  assert.deepEqual([jump.width, jump.height], [RUNNER.width, RUNNER.height]);
  assert.deepEqual([flat.width, flat.height], [FLAT.width, FLAT.height]);
});

test('each foe has two pictures of the same size, small enough to be jumped over', () => {
  const still = Object.entries(FOE_PICTURES).filter(([, pair]) => !rowsThatDiffer(...pair).length).map(([name]) => name);
  assert.deepEqual(still, ['stump'], 'only a stump has a reason not to move');
  Object.values(FOE_PICTURES).forEach(([picture]) => assert.ok(picture.height <= 26));
});

test('each place fills the view, and its layers can follow one another', () => {
  BIOMES.forEach(({ far, ground }) => {
    far.forEach(({ width, height }) => assert.deepEqual([width, height], [TILE, GROUND]));
    assert.deepEqual([ground.width, ground.height], [TILE, VIEW_HEIGHT - GROUND]);
    assert.ok(ground.pixels.every(Boolean), 'no hole in the ground');
  });
  assert.equal(ARCH.height, GROUND);
});

test('a foe asks for a roll of the sheet, with its bonus', () => {
  const data = {
    niveau: '5', constitution: '16', charisme: '14', maitrise_sauvegarde_constitution: 'true',
  };
  assert.match(testOf('cube', data).label, /Constitution/);
  assert.ok(testOf('cube', data).bonus >= 3);
  assert.equal(testOf('kobold', data).bonus, 2);
  assert.equal(new Set(Object.values(CHALLENGES).flatMap(({ passedKey, failedKey }) => [passedKey, failedKey])).size, Object.keys(CHALLENGES).length * 2);
});

test('a natural 20 always saves, a natural 1 never does, and a lucky die throws the rest again', () => {
  const roll = (natural: number, total: number, rerolls = 0) => outcomeOf({
    natural, total, difficulty: 14, rerolls,
  });
  assert.equal(roll(20, 12), 'triumph');
  assert.equal(roll(1, 30, 2), 'caught');
  assert.equal(roll(9, 14), 'saved');
  assert.equal(roll(9, 13), 'caught');
  assert.equal(roll(9, 13, 1), 'again');
});
