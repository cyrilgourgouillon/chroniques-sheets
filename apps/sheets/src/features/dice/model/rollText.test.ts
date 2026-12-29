import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkRequest, expressionRequest, performRoll } from '@chroniques/dice-core';
import { announceRoll } from './rollText';

test('announces the three attacks, their damage and the miss in order', (context) => {
  const values = [12, 6, 20, 6, 5, 3];
  const sides = [20, 8, 20, 8, 8, 20];
  context.mock.method(Math, 'random', () => (values.shift()! - 0.5) / sides.shift()!);
  const roll = performRoll({
    ...checkRequest('Épée · attaque', 5),
    damage: {
      normal: expressionRequest('1d8+3', { name: 'Épée · dégâts' })!,
      critical: expressionRequest('1d8+3', { name: 'Épée · dégâts critiques', critical: true })!,
      withAttack: true,
    },
    repeat: 3,
    target: { kind: 'armor', value: 14 },
  });
  assert.equal(announceRoll(roll), 'Épée · attaque : 17, Touché, 9 dégâts ; 25, Critique, Touché, 14 dégâts ; 8, Raté');
});
