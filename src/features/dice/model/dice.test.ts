import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  criticalOf,
  parseDiceExpression,
  rollCheck,
  rollDie,
  rollDice,
  rollExpression,
} from './dice';

const withRandomValues = (values, callback) => {
  const originalRandom = Math.random;
  let index = 0;
  Math.random = () => {
    const value = values[index % values.length];
    index += 1;
    return value;
  };
  try {
    callback();
  } finally {
    Math.random = originalRandom;
  }
};

describe('dice', () => {
  test('should roll die values within range when random values are at their bounds', () => {
    withRandomValues([0, 0.999], () => {
      assert.equal(rollDie(6), 1);
      assert.equal(rollDie(6), 6);
    });
  });

  test('should cap dice count and return consistent totals when a roll is requested', () => {
    withRandomValues([0], () => {
      const roll = rollDice(8, 25);
      assert.equal(roll.dice.length, 20);
      assert.equal(roll.total, 20);
      assert.equal(roll.label, '20d8');
      assert.deepEqual(roll.kept, roll.dice);
      assert.equal(roll.modifier, 0);
    });

    withRandomValues([0.5], () => {
      assert.equal(rollDice(6, 2, { label: 'Dégâts' }).label, 'Dégâts');
    });
  });

  test('should keep the higher or lower die when rolling with advantage or disadvantage', () => {
    withRandomValues([0.95, 0.1], () => {
      assert.deepEqual(rollCheck({ label: 'Test', bonus: 3, mode: 'avantage' }), {
        label: 'Test',
        sides: 20,
        mode: 'avantage',
        dice: [20, 3],
        kept: [20],
        modifier: 3,
        total: 23,
      });
    });

    withRandomValues([0.95, 0.1], () => {
      assert.deepEqual(rollCheck({ label: 'Test', bonus: -1, mode: 'desavantage' }).kept, [3]);
      assert.equal(rollCheck({ label: 'Test', mode: 'desavantage' }).total, 3);
    });
  });

  test('should parse dice expressions when valid and reject them when malformed', () => {
    assert.deepEqual(parseDiceExpression(' 2d6 + 3 '), { groups: [{ count: 2, sides: 6 }], modifier: 3 });
    assert.deepEqual(parseDiceExpression('d20'), { groups: [{ count: 1, sides: 20 }], modifier: 0 });
    assert.deepEqual(parseDiceExpression('1d8 - 1'), { groups: [{ count: 1, sides: 8 }], modifier: -1 });
    assert.deepEqual(parseDiceExpression('2d6 + 3 - 1 + D 8 + 17d4'), {
      groups: [{ count: 2, sides: 6 }, { count: 1, sides: 8 }, { count: 17, sides: 4 }],
      modifier: 2,
    });
    for (const expression of ['', '0d6', 'd0', '2d6+-1', '1d6.5', '21d6', '100d6', '12d6+9d8', '1d6+0d8', 'd4+', 'd4+text']) {
      assert.equal(parseDiceExpression(expression), null, expression);
    }
  });

  test('rolls and animates mixed dice with each die’s own side count', () => {
    withRandomValues([0, 0.999, 0.999, 0.999], () => {
      const roll = rollExpression('2d6+d8+d20-2')!;
      assert.deepEqual(roll.dice, [1, 6, 8, 20]);
      assert.deepEqual(roll.dieSides, [6, 6, 8, 20]);
      assert.equal(roll.total, 33);
      assert.equal(criticalOf(roll), null);
    });
  });

  test('doubles every dice group for critical damage without doubling the modifier or raising the input limit', () => {
    withRandomValues([0, 0.999], () => {
      const critical = { doubleDice: true };
      const roll = rollExpression('2d6+d8-3', 'Dégâts critiques', critical)!;
      assert.deepEqual(roll.dieSides, [6, 6, 6, 6, 8, 8]);
      assert.equal(roll.modifier, -3);
      assert.equal(roll.total, 20);
      assert.equal(rollExpression('20d6', 'Maximum', critical)!.dice.length, 40);
      assert.equal(rollExpression('21d6', 'Dépassement', critical), null);
      assert.equal(rollExpression('d4503599627370496', 'Dépassement', critical), null);
    });
  });

  test('should apply expression modifiers and identify criticals when a d20 is rolled', () => {
    withRandomValues([0, 0.999], () => {
      assert.deepEqual(rollExpression('2d6+3'), {
        label: '2d6+3',
        sides: 6,
        dice: [1, 6],
        kept: [1, 6],
        modifier: 3,
        total: 10,
      });
      assert.equal(rollExpression('1d8', 'Épée · dégâts').label, 'Épée · dégâts');
      assert.equal(rollExpression('invalid'), null);
    });

    assert.equal(criticalOf({ sides: 20, kept: [20] }), 'reussite');
    assert.equal(criticalOf({ sides: 20, kept: [1] }), 'echec');
    assert.equal(criticalOf({ sides: 20, kept: [10] }), null);
    assert.equal(criticalOf({ sides: 6, kept: [6] }), null);
    assert.equal(criticalOf({ sides: 20, kept: [20, 1] }), null);
  });
});
