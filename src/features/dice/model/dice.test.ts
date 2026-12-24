import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  allowsAdvantage, canRepeat, checkRequest, criticalOf, expressionRequest, formatDiceExpression, parseDiceExpression, performRoll,
  rollDie, writeDiceExpression, type ExpressionOptions, type Roll,
} from './dice';
import { announceRoll } from './rollText';
import { forgottenModes, withSecondD20 } from './secondD20';

function withRandomValues<T>(values: number[], callback: () => T): T {
  const originalRandom = Math.random;
  let index = 0;
  Math.random = () => {
    const value = values[index % values.length];
    index += 1;
    return value;
  };
  try {
    return callback();
  } finally {
    Math.random = originalRandom;
  }
}

/** The random value that rolls `value` on a die. */
const face = (value: number, sides: number) => (value - 0.5) / sides;
const values = ({ dice }: Pick<Roll, 'dice'>) => dice.map(({ value }) => value);
const keptValues = ({ dice }: Roll) => dice.filter(({ dropped }) => !dropped).map(({ value }) => value);
const rollExpression = (input: string, options?: ExpressionOptions) => performRoll(expressionRequest(input, options)!);

describe('dice', () => {
  test('rolls within range when random values are at their bounds', () => {
    withRandomValues([0, 0.999], () => {
      assert.equal(rollDie(6), 1);
      assert.equal(rollDie(6), 6);
    });
  });

  test('keeps the higher or lower die when rolling a check with advantage or disadvantage', () => {
    withRandomValues([0.95, 0.1], () => {
      const advantage = performRoll(checkRequest('Test', 3, 'avantage'));
      assert.deepEqual(advantage.dice, [{ sides: 20, value: 20, dropped: false }, { sides: 20, value: 3, dropped: true }]);
      assert.equal(advantage.total, 23);
      assert.equal(advantage.critical, 'reussite');
    });
    withRandomValues([0.95, 0.1], () => {
      const disadvantage = performRoll(checkRequest('Test', -1, 'desavantage'));
      assert.deepEqual(keptValues(disadvantage), [3]);
      assert.equal(disadvantage.total, 2);
    });
  });

  test('discards exactly one die of a tied check', () => {
    withRandomValues([0.5], () => {
      for (const mode of ['avantage', 'desavantage'] as const) {
        assert.deepEqual(performRoll(checkRequest('Test', 0, mode)).dice.map(({ dropped }) => dropped), [false, true]);
      }
    });
  });

  test('parses valid expressions and rejects malformed ones', () => {
    assert.deepEqual(parseDiceExpression(' 2d6 + 3 '), { groups: [{ count: 2, sides: 6 }], modifier: 3 });
    assert.deepEqual(parseDiceExpression('d20'), { groups: [{ count: 1, sides: 20 }], modifier: 0 });
    assert.deepEqual(parseDiceExpression('1d8 - 1'), { groups: [{ count: 1, sides: 8 }], modifier: -1 });
    assert.deepEqual(parseDiceExpression('2d6 + 3 - 1 + D 8 + 37d4'), {
      groups: [{ count: 2, sides: 6 }, { count: 1, sides: 8 }, { count: 37, sides: 4 }],
      modifier: 2,
    });
    assert.deepEqual(parseDiceExpression('3 + 1d8'), { groups: [{ count: 1, sides: 8 }], modifier: 3 });
    assert.deepEqual(parseDiceExpression('-1+2+d8'), { groups: [{ count: 1, sides: 8 }], modifier: 1 });
    for (const expression of [
      '3', '-3', '3 1d8', '3+', '+3+1d8', '', '0d6', 'd0', '2d6+-1', '1d6.5', '41d6', '100d6', '22d6+19d8', '1d6+0d8', 'd4+', 'd4+text',
      '4d6kh5', '4d6kh0', 'd4503599627370496', '4d6kx2',
    ]) {
      assert.equal(parseDiceExpression(expression), null, expression);
    }
  });

  test('keeps the highest or lowest dice of a group', () => {
    const rolled = [1, 6, 3, 5].map((value) => face(value, 6));
    withRandomValues(rolled, () => {
      const roll = rollExpression('4d6kh3');
      assert.deepEqual(values(roll), [1, 6, 3, 5]);
      assert.deepEqual(keptValues(roll), [6, 3, 5]);
      assert.equal(roll.total, 14);
    });
    withRandomValues(rolled, () => assert.deepEqual(keptValues(rollExpression('4d6kl2')), [1, 3]));
    withRandomValues(rolled, () => assert.deepEqual(keptValues(rollExpression('4d6 k 1 + 2')), [6]));
    assert.deepEqual(parseDiceExpression('2d20KH'), {
      groups: [{ count: 2, sides: 20, keep: { rank: 'highest', count: 1 } }], modifier: 0,
    });
  });

  test('writes expressions back as typed and formats them for reading', () => {
    for (const expression of ['2d6+1d8-1', '4d6kh3', '2d20kl1+5']) {
      assert.equal(writeDiceExpression(parseDiceExpression(expression)!), expression);
    }
    assert.equal(formatDiceExpression(parseDiceExpression('2d6+1d8-1')!), '2d6 + d8 − 1');
    assert.equal(formatDiceExpression(parseDiceExpression('4d6kh3+2')!), '4d6kh3 + 2');
  });

  test('applies advantage to the d20 of an expression and to nothing else', () => {
    withRandomValues([face(4, 20), face(17, 20), face(3, 4)], () => {
      const roll = rollExpression('d20+1d4+5', { mode: 'avantage' });
      assert.deepEqual(values(roll), [4, 17, 3]);
      assert.equal(roll.total, 25);
      assert.equal(roll.request.formula, '2d20kh1 + d4 + 5');
    });
    withRandomValues([0], () => assert.equal(rollExpression('2d6', { mode: 'avantage' }).dice.length, 2));
    assert.equal(allowsAdvantage(parseDiceExpression('d20+3')!), true);
    for (const expression of ['2d20', '2d20kh1', '2d6']) assert.equal(allowsAdvantage(parseDiceExpression(expression)!), false);
  });

  test('rolls mixed dice with each die’s own side count', () => {
    withRandomValues([0, 0.999, 0.999, 0.999], () => {
      const roll = rollExpression('2d6+d8+d20-2');
      assert.deepEqual(roll.dice.map(({ sides, value }) => [sides, value]), [[6, 1], [6, 6], [8, 8], [20, 20]]);
      assert.equal(roll.total, 33);
      assert.equal(roll.critical, null);
    });
  });

  test('doubles every dice group for critical damage without doubling the modifier or raising the input limit', () => {
    withRandomValues([0, 0.999], () => {
      const roll = rollExpression('2d6+d8-3', { critical: true });
      assert.deepEqual(roll.dice.map(({ sides }) => sides), [6, 6, 6, 6, 8, 8]);
      assert.equal(roll.modifier, -3);
      assert.equal(roll.total, 20);
      assert.equal(rollExpression('40d6').dice.length, 40);
      assert.equal(rollExpression('40d6', { critical: true }).dice.length, 80);
      assert.equal(expressionRequest('41d6', { critical: true }), null);
    });
    withRandomValues([0, 0.999], () => assert.equal(keptValues(rollExpression('2d6kh1', { critical: true })).length, 2));
  });

  test('names a roll after its label, its name or its expression', () => {
    assert.equal(expressionRequest('2d6+3')!.label, '2d6+3');
    assert.equal(expressionRequest('1d8', { name: 'Épée · dégâts' })!.label, 'Épée · dégâts');
    assert.equal(expressionRequest('invalid'), null);
    assert.equal(checkRequest('Force', -2).formula, '−2');
    assert.equal(checkRequest('Force').formula, '');
  });

  test('identifies a natural 20 or 1 on the only die that counts', () => {
    const die = (value: number, sides = 20, dropped = false) => ({ sides, value, dropped });
    assert.equal(criticalOf({ dice: [die(20)] }), 'reussite');
    assert.equal(criticalOf({ dice: [die(1), die(12, 20, true)] }), 'echec');
    assert.equal(criticalOf({ dice: [die(10)] }), null);
    assert.equal(criticalOf({ dice: [die(6, 6)] }), null);
    assert.equal(criticalOf({ dice: [die(20), die(1)] }), null);
  });
});

describe('attacks', () => {
  const damage = (withAttack: boolean) => ({
    normal: expressionRequest('1d8+3', { name: 'Épée · dégâts' })!,
    critical: expressionRequest('1d8+3', { name: 'Épée · dégâts critiques', critical: true })!,
    withAttack,
  });
  const attack = (withAttack: boolean) => ({ ...checkRequest('Épée · attaque', 5), damage: damage(withAttack) });

  test('offers the damage that matches the attack, and none after a natural 1', () => {
    const followUp = (natural: number) => withRandomValues([face(natural, 20)], () => performRoll(attack(false)).followUp);
    assert.equal(followUp(12)?.label, 'Épée · dégâts');
    assert.equal(followUp(20)?.label, 'Épée · dégâts critiques');
    assert.equal(followUp(20)?.formula, '2d8 + 3');
    assert.equal(followUp(1), undefined);
  });

  test('throws the damage with the attack', () => {
    withRandomValues([face(12, 20), face(6, 8)], () => {
      const roll = performRoll(attack(true));
      assert.equal(roll.total, 17);
      assert.equal(roll.damage?.total, 9);
      assert.equal(roll.followUp, undefined);
    });
  });

  test('completes the damage of a critical hit thrown with the attack', () => {
    withRandomValues([face(20, 20), face(6, 8), face(5, 8)], () => {
      const roll = performRoll(attack(true));
      assert.equal(roll.damage?.total, 9);
      assert.equal(roll.followUp?.formula, 'd8 + 9');
      assert.equal(performRoll(roll.followUp!).total, 14);
    });
  });

  test('tells whether it reaches the armor class: a natural 20 always, a natural 1 never', () => {
    const aimed = (natural: number, value: number) => withRandomValues([face(natural, 20)], () => performRoll({ ...attack(false), target: { kind: 'armor', value } }));
    assert.deepEqual([aimed(9, 14).success, aimed(8, 14).success, aimed(20, 40).success, aimed(1, 2).success], [true, false, true, false]);
    // A miss offers no damage.
    assert.deepEqual([aimed(9, 14).followUp?.label, aimed(8, 14).followUp], ['Épée · dégâts', undefined]);
  });

  test('a check only counts its total', () => {
    const check = (natural: number, value: number) => withRandomValues([face(natural, 20)], () => performRoll({ ...checkRequest('Athlétisme', 5), target: { kind: 'difficulty', value } }).success);
    assert.deepEqual([check(10, 15), check(9, 15), check(20, 30), check(1, 5)], [true, false, false, true]);
  });

  test('a series throws each attack with its damage: doubled on a critical hit, none on a miss', () => {
    withRandomValues([face(12, 20), face(6, 8), face(20, 20), face(6, 8), face(5, 8), face(3, 20)], () => {
      const roll = performRoll({ ...attack(true), repeat: 3, target: { kind: 'armor', value: 14 } });
      assert.deepEqual(roll.strikes?.map(({ result, success, damage: dealt }) => [result.total, success, dealt?.total]), [[17, true, 9], [25, true, 14], [8, false, undefined]]);
      assert.deepEqual([roll.dice.length, roll.damage?.dice.length, roll.damage?.total, roll.critical], [3, 3, 23, null]);
      assert.equal(announceRoll(roll), 'Épée · attaque : 17, Touché, 9 dégâts ; 25, Critique, Touché, 14 dégâts ; 8, Raté');
    });
    assert.equal(canRepeat(attack(true), 8), true);
    assert.equal(canRepeat(expressionRequest('40d6')!, 2), true);
    assert.equal(canRepeat(expressionRequest('40d6')!, 3), false);
  });
});

describe('an advantage remembered too late', () => {
  const thrown = (input: string, faces: [value: number, sides: number][], options?: ExpressionOptions) => withRandomValues(faces.map(([value, sides]) => face(value, sides)), () => rollExpression(input, options));
  const completed = (roll: Roll, mode: 'avantage' | 'desavantage', ...faces: [value: number, sides: number][]) => withRandomValues(faces.map(([value, sides]) => face(value, sides)), () => withSecondD20(roll, mode));

  test('throws one more d20, and leaves the first one as it fell', () => {
    const roll = withRandomValues([face(7, 20)], () => performRoll(checkRequest('Test', 3)));
    const better = completed(roll, 'avantage', [15, 20]);
    assert.deepEqual([values(better), keptValues(better), better.total, better.request.mode], [[7, 15], [15], 18, 'avantage']);
    assert.deepEqual(better.completes, { roll, thrown: [{ sides: 20, value: 15, dropped: false }] });
    const same = completed(roll, 'avantage', [2, 20]);
    assert.deepEqual([keptValues(same), same.total], [[7], 10]);
    assert.deepEqual([keptValues(completed(roll, 'desavantage', [2, 20])), completed(roll, 'desavantage', [2, 20]).total], [[2], 5]);
    // On a tie, the die that has just fallen is the one that counts.
    assert.deepEqual(completed(roll, 'avantage', [7, 20]).dice.map(({ dropped }) => dropped), [true, false]);
  });

  test('is only offered for a check rolled normally, and where it can change something', () => {
    assert.deepEqual(forgottenModes(thrown('1d20+3', [[7, 20]])), ['avantage', 'desavantage']);
    assert.deepEqual(forgottenModes(thrown('1d20+3', [[20, 20]])), ['desavantage']);
    assert.deepEqual(forgottenModes(thrown('1d20+3', [[1, 20]])), ['avantage']);
    assert.deepEqual(forgottenModes(thrown('1d20', [[7, 20], [8, 20]], { mode: 'avantage' })), []);
    assert.deepEqual(forgottenModes(thrown('2d6', [[3, 6]])), []);
    assert.deepEqual(forgottenModes(completed(thrown('1d20', [[7, 20]]), 'avantage', [3, 20])), []);
    assert.deepEqual(forgottenModes(performRoll({ ...checkRequest('Test'), repeat: 3 })), []);
  });

  test('keeps the other dice of the roll, wherever the d20 is', () => {
    const roll = thrown('1d4+1d20+2', [[3, 4], [9, 20]]);
    const better = completed(roll, 'avantage', [16, 20]);
    assert.deepEqual([values(better), better.total, better.request.formula], [[3, 9, 16], 21, 'd4 + 2d20kh1 + 2']);
  });

  test('an attack that hits at last brings its damage, and one that misses loses it', () => {
    const damage = { normal: expressionRequest('1d8+3')!, critical: expressionRequest('1d8+3', { critical: true })!, withAttack: true };
    const request = { ...checkRequest('Épée', 5), damage, target: { kind: 'armor' as const, value: 15 } };
    const missed = withRandomValues([face(4, 20)], () => performRoll(request));
    assert.deepEqual([missed.success, missed.damage], [false, undefined]);
    const hit = completed(missed, 'avantage', [12, 20], [6, 8]);
    assert.deepEqual([hit.success, hit.damage?.total, hit.completes?.thrown.map(({ value }) => value)], [true, 9, [12, 6]]);
    // The damage of the first throw is not thrown again.
    const landed = withRandomValues([face(12, 20), face(6, 8)], () => performRoll(request));
    const critical = completed(landed, 'avantage', [20, 20]);
    assert.deepEqual([critical.critical, critical.damage?.total, critical.completes?.thrown.length, critical.followUp?.alreadyDealt], ['reussite', 9, 1, 9]);
    assert.deepEqual([completed(landed, 'desavantage', [3, 20]).success, completed(landed, 'desavantage', [3, 20]).damage], [false, undefined]);
  });
});
