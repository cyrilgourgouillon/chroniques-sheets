import assert from 'node:assert/strict';
import test from 'node:test';
import { changeHitPoints, readHitPoints } from './hitPoints';

const sheet = { points_vie_actuel: '20', points_vie_max: '42', points_vie_temp: '5' };

test('damage eats the temporary hit points first and stops at zero', () => {
  assert.deepEqual(readHitPoints(changeHitPoints(sheet, 'damage', 3)), { current: 20, temporary: 2, maximum: 42 });
  assert.deepEqual(readHitPoints(changeHitPoints(sheet, 'damage', 12)), { current: 13, temporary: 0, maximum: 42 });
  assert.equal(readHitPoints(changeHitPoints(sheet, 'damage', 99)).current, 0);
});

test('healing stops at the maximum, when there is one', () => {
  assert.equal(readHitPoints(changeHitPoints(sheet, 'heal', 99)).current, 42);
  assert.equal(readHitPoints(changeHitPoints({ points_vie_actuel: '3' }, 'heal', 9)).current, 12);
});

test('temporary hit points keep the best of both', () => {
  assert.equal(readHitPoints(changeHitPoints(sheet, 'temp', 3)).temporary, 5);
  assert.equal(readHitPoints(changeHitPoints(sheet, 'temp', 8)).temporary, 8);
  assert.equal(changeHitPoints(sheet, 'heal', 0), sheet);
});

test('a character brought back from 0 has no death save left', () => {
  const dying = {
    points_vie_actuel: '0', points_vie_max: '10', mort_succes_1: 'true', mort_echecs_1: 'true',
  };
  assert.deepEqual(changeHitPoints(dying, 'heal', 3), { points_vie_actuel: '3', points_vie_max: '10' });
  assert.equal(changeHitPoints(dying, 'temp', 3).mort_succes_1, 'true');
});
