import assert from 'node:assert/strict';
import test from 'node:test';
import { inventoryQuantity, isItemInCombat, withStockChanged } from './inventory';

test('keeps at hand the checked items and those with dice, unless told otherwise', () => {
  const bag = {
    inventaire1_nom: 'Corde',
    inventaire2_jets: ['2d4+2'],
    inventaire3_jets: [{ name: 'Souffle', expression: '3d6' }],
    inventaire3_combat: 'false',
    inventaire4_combat: 'true',
    inventaire5_jets: [''],
  };
  assert.deepEqual([0, 1, 2, 3, 4].map((row) => isItemInCombat(bag, row)), [false, true, false, true, false]);
});

test('a stock never goes below zero', () => {
  assert.equal(inventoryQuantity(withStockChanged({ inventaire1_quantite: '1' }, 0, -3), 0), 0);
  assert.equal(inventoryQuantity(withStockChanged({}, 0, 2), 0), 2);
});
