import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  afterDeathSave, areDeathSavesOver, isDead, revived, withDeathSaveMarks, DEATH_SAVE_FAILURE, DEATH_SAVE_SUCCESS,
} from './deathSaves';
import {
  afterHitDie, hitDieExpression, hitDieSides, remainingHitDice,
} from './hitDice';

describe('death saves', () => {
  test('mark a success from 10 and a failure below', () => {
    assert.deepEqual(afterDeathSave({}, 10), { mort_succes_1: 'true' });
    assert.deepEqual(afterDeathSave({ mort_echecs_1: 'true' }, 9), { mort_echecs_1: 'true', mort_echecs_2: 'true' });
  });

  test('fill the first empty box, wherever the player ticked', () => {
    assert.deepEqual(afterDeathSave({ mort_succes_2: 'true', mort_succes_1: 'false' }, 15), {
      mort_succes_1: 'true', mort_succes_2: 'true',
    });
  });

  test('count a natural 1 twice without overflowing', () => {
    assert.deepEqual(afterDeathSave({}, 1), { mort_echecs_1: 'true', mort_echecs_2: 'true' });
    const lastFailure = afterDeathSave({ mort_echecs_1: 'true', mort_echecs_2: 'true' }, 1);
    assert.deepEqual(Object.keys(lastFailure).sort(), ['mort_echecs_1', 'mort_echecs_2', 'mort_echecs_3']);
    assert.equal(areDeathSavesOver(lastFailure), true);
  });

  test('bring the character back with 1 hit point on a natural 20', () => {
    assert.deepEqual(afterDeathSave({ points_vie_actuel: '0', mort_echecs_1: 'true', mort_succes_1: 'true' }, 20), { points_vie_actuel: '1' });
  });
});

describe('hit dice', () => {
  test('take their size from the choice, the typed count, then the class', () => {
    assert.equal(hitDieSides({ classe: 'Guerrière' }), 10);
    assert.equal(hitDieSides({ classe: 'Rôdeur' }), 10);
    assert.equal(hitDieSides({ classe: 'Wizard' }), 6);
    assert.equal(hitDieSides({ classe: 'Barbare' }), 12);
    assert.equal(hitDieSides({ classe: 'Clerc' }), 8);
    assert.equal(hitDieSides({}), 8);
    assert.equal(hitDieSides({ classe: 'Clerc', des_vie_max: '5d12' }), 12);
    assert.equal(hitDieSides({ classe: 'Clerc', des_vie_max: '5', des_vie_type: '6' }), 6);
  });

  test('add the constitution modifier', () => {
    assert.equal(hitDieExpression({ classe: 'Barde', constitution: '14' }), '1d8+2');
    assert.equal(hitDieExpression({ classe: 'Barde', constitution: '7' }), '1d8-2');
  });

  test('spend one die and heal up to the maximum', () => {
    assert.deepEqual(afterHitDie({ des_vie: '3', points_vie_actuel: '20', points_vie_max: '42' }, 7), {
      des_vie: '2', points_vie_actuel: '27', points_vie_max: '42',
    });
    assert.equal(afterHitDie({ des_vie: '3', points_vie_actuel: '40', points_vie_max: '42' }, 7).points_vie_actuel, '42');
    assert.equal(afterHitDie({ des_vie: '3d10', points_vie_actuel: '1' }, -2).points_vie_actuel, '2');
    assert.equal(afterHitDie({ des_vie: '3d10' }, 5).des_vie, '2d10');
  });

  test('follow the dice of each class when a character has two', () => {
    const data = { des_vie_max: '3d8+2d10', des_vie: '1d8+2d10', points_vie_actuel: '10' };
    assert.equal(remainingHitDice(data), 3);
    const afterFirst = afterHitDie(data, 5);
    assert.equal(afterFirst.des_vie, '0d8+2d10');
    assert.equal(hitDieSides(afterFirst), 10);
    assert.equal(afterHitDie({ ...data, des_vie_type: '10' }, 5).des_vie, '1d8+1d10');
    assert.equal(afterHitDie({ des_vie_max: '3d8+2d10' }, 5).des_vie, '2d8+2d10');
  });

  test('start with one die per level and stop when none is left', () => {
    assert.equal(remainingHitDice({ niveau: '4' }), 4);
    assert.equal(remainingHitDice({ niveau: '4', des_vie_max: '3' }), 3);
    const spent = { des_vie: '0', points_vie_actuel: '3' };
    assert.equal(afterHitDie(spent, 6), spent);
  });

  test('never lower hit points already above the maximum', () => {
    assert.equal(afterHitDie({ des_vie: '1', points_vie_actuel: '50', points_vie_max: '42' }, 5).points_vie_actuel, '50');
  });
});

test('three failures at 0 hit points are a death, from which one comes back with 1 HP and a clean slate', () => {
  const down = { nom_personnage: 'Kaela', points_vie_actuel: '0', points_vie_max: '42' };
  const fallen = withDeathSaveMarks(withDeathSaveMarks(down, DEATH_SAVE_SUCCESS, 2), DEATH_SAVE_FAILURE, 3);
  assert.equal(isDead(withDeathSaveMarks(down, DEATH_SAVE_FAILURE, 2)), false);
  assert.equal(isDead(withDeathSaveMarks(down, DEATH_SAVE_SUCCESS, 3)), false);
  assert.equal(isDead(fallen), true);
  // Healed since: the boxes left ticked no longer mean anything.
  assert.equal(isDead({ ...fallen, points_vie_actuel: '7' }), false);
  assert.deepEqual(revived(fallen), { ...down, points_vie_actuel: '1' });
});
