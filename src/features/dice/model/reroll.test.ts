import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  checkRequest, diceOf, expressionRequest, freshCritical, performRoll, type Roll, type RollRequest,
} from './dice';
import { withReroll } from './reroll';
import { forgottenModes, withSecondD20 } from './secondD20';

type Face = [value: number, sides: number];

/** The dice fall on these faces, in order, and no other die is thrown. */
function falling<T>(faces: readonly Face[], callback: () => T): T {
  const { random } = Math;
  const left = [...faces];
  Math.random = () => {
    const [value, sides] = left.shift() ?? assert.fail('one die too many');
    return (value - 0.5) / sides;
  };
  try {
    const result = callback();
    assert.equal(left.length, 0, 'dice left in the hand');
    return result;
  } finally {
    Math.random = random;
  }
}
const thrown = (request: RollRequest, ...faces: Face[]) => falling(faces, () => performRoll(request));
const again = (roll: Roll, place: number, ...faces: Face[]) => falling(faces, () => withReroll(roll, place));
/** What each die shows, with a star when it is set aside. */
const read = (roll: Roll) => diceOf(roll).map(({ value, dropped }) => `${value}${dropped ? '*' : ''}`).join(' ');

const damage = { normal: expressionRequest('2d6+3')!, critical: expressionRequest('2d6+3', { critical: true })!, withAttack: true };
const attack = (armor?: number): RollRequest => ({
  ...checkRequest('Espadon', 5), damage, ...(armor ? { target: { kind: 'armor', value: armor } } : {}),
});

describe('one die thrown again', () => {
  test('takes its own place, and leaves the others as they fell', () => {
    const roll = thrown(attack(), [12, 20], [1, 6], [5, 6]);
    const better = again(roll, 1, [6, 6]);
    assert.deepEqual([read(better), better.total, better.damage?.total], ['12 6 5', 17, 14]);
    assert.deepEqual(better.damage?.dice[0].former, [1]);
    assert.deepEqual([better.completes?.roll, better.completes?.thrown.map(({ value }) => value)], [roll, [6]]);
    assert.deepEqual(better.completes?.again, { place: 1, from: [0, 1, 2] });
    // As often as the table allows it.
    assert.deepEqual(again(better, 1, [2, 6]).damage?.dice[0].former, [1, 6]);
    assert.deepEqual([read(again(roll, 0, [9, 20])), again(roll, 0, [9, 20]).total], ['9 1 5', 14]);
    assert.equal(withReroll(roll, 7), roll);
  });

  test('is chosen among the dice to keep, and never set aside on a tie', () => {
    const roll = thrown(expressionRequest('4d6kh3+1d4')!, [1, 6], [5, 6], [3, 6], [4, 6], [2, 4]);
    assert.deepEqual([read(roll), roll.total], ['1* 5 3 4 2', 14]);
    assert.deepEqual([read(again(roll, 0, [6, 6])), again(roll, 0, [6, 6]).total], ['6 5 3* 4 2', 17]);
    assert.equal(read(again(roll, 0, [3, 6])), '3 5 3* 4 2');
    // Those of another group have nothing to do with it.
    assert.equal(read(again(roll, 4, [4, 4])), '1* 5 3 4 4');

    const lucky = thrown(checkRequest('Test', 2, 'avantage'), [1, 20], [1, 20]);
    assert.deepEqual([read(lucky), lucky.critical], ['1 1*', 'echec']);
    const saved = again(lucky, 0, [15, 20]);
    assert.deepEqual([read(saved), saved.total, saved.critical], ['15 1*', 17, null]);
  });

  test('changes what the attack is worth, and what it offers next', () => {
    const roll = thrown(attack(), [1, 20], [4, 6], [5, 6]);
    assert.deepEqual([roll.critical, roll.followUp], ['echec', undefined]);
    const critical = again(roll, 0, [20, 20]);
    assert.deepEqual([critical.critical, critical.damage?.total, critical.followUp?.alreadyDealt], ['reussite', 12, 12]);
    // The dice of the critical hit are added to what the damage has become.
    const stronger = again(critical, 1, [6, 6]);
    assert.deepEqual([stronger.critical, stronger.damage?.total, stronger.followUp?.alreadyDealt], ['reussite', 14, 14]);
    // The 20 has already been celebrated: another die does not make it start over.
    assert.deepEqual([roll, critical, stronger].map(freshCritical), ['echec', 'reussite', null]);
  });

  test('brings the damage of an attack that hits at last, and takes it away from one that misses', () => {
    const missed = thrown(attack(15), [4, 20]);
    const hit = again(missed, 0, [12, 20], [2, 6], [6, 6]);
    assert.deepEqual([hit.success, read(hit), hit.damage?.total], [true, '12 2 6', 11]);
    assert.deepEqual([hit.completes?.again?.from, hit.completes?.thrown.length], [[0, undefined, undefined], 3]);
    const lost = again(hit, 0, [3, 20]);
    assert.deepEqual([lost.success, read(lost), lost.damage, lost.completes?.again?.from], [false, '3', undefined, [0]]);
  });

  test('only touches its own attack in a series', () => {
    const roll = thrown({ ...attack(15), repeat: 3 }, [12, 20], [1, 6], [2, 6], [4, 20], [20, 20], [3, 6], [3, 6], [3, 6], [3, 6]);
    assert.deepEqual([read(roll), roll.damage?.total], ['12 4 20 1 2 3 3 3 3', 21]);
    // The second attack hits: its damage comes between that of the others.
    const second = again(roll, 1, [11, 20], [5, 6], [6, 6]);
    assert.deepEqual([read(second), second.damage?.total], ['12 11 20 1 2 5 6 3 3 3 3', 35]);
    assert.deepEqual(second.completes?.again?.from, [0, 1, 2, 3, 4, undefined, undefined, 5, 6, 7, 8]);
    // A die of the doubled damage, at the very end.
    const last = again(second, 10, [6, 6]);
    assert.deepEqual([read(last), last.strikes?.[2].damage?.total], ['12 11 20 1 2 5 6 3 3 3 6', 18]);
    // No longer a critical hit: what it deals is thrown again.
    const plain = again(roll, 2, [10, 20], [2, 6], [2, 6]);
    assert.deepEqual([plain.strikes?.[2].critical, read(plain)], [null, '12 4 10 1 2 2 2']);
    assert.deepEqual(plain.completes?.again?.from, [0, 1, 2, 3, 4, undefined, undefined]);
  });

  test('leaves room for an advantage remembered too late, before or after', () => {
    const roll = again(thrown(checkRequest('Test', 3), [1, 20]), 0, [7, 20]);
    assert.deepEqual(forgottenModes(roll), ['avantage', 'desavantage']);
    const late = falling([[4, 20]], () => withSecondD20(roll, 'avantage'));
    assert.deepEqual([read(late), late.total], ['7 4*', 10]);
    const [first, second] = [again(late, 0, [2, 20]), again(late, 1, [18, 20])];
    assert.deepEqual([read(first), first.total, read(second), second.total], ['2* 4', 7, '7* 18', 21]);
  });
});
