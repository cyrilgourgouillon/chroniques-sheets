import assert from 'node:assert/strict';
import test from 'node:test';
import { ammunitionOf, possibleAmmunition, spendAmmunition } from './ammunition';

const SHEET = {
  arme1_nom: 'Arc', arme1_munition: 'fleches', inventaire_lignes: '3', inventaire1_nom: 'Corde', inventaire1_quantite: '1', inventaire2_nom: 'Flèches', inventaire2_quantite: '2',
};

test('each attack takes one from the bag, down to none', () => {
  assert.deepEqual(ammunitionOf(SHEET, 0), { name: 'Flèches', item: 1, left: 2 });
  const once = spendAmmunition(SHEET, 0);
  assert.equal(ammunitionOf(once, 0)?.left, 1);
  const empty = spendAmmunition(once, 0);
  assert.equal(ammunitionOf(empty, 0)?.left, 0);
  assert.equal(spendAmmunition(empty, 0), empty);
});

test('a weapon without ammunition, or whose ammunition has left the bag, changes nothing', () => {
  assert.equal(ammunitionOf(SHEET, 1), null);
  assert.equal(spendAmmunition(SHEET, 1), SHEET);
  const lost = { ...SHEET, inventaire2_nom: 'Rations' };
  assert.deepEqual(ammunitionOf(lost, 0), { name: 'fleches', item: null, left: 0 });
  assert.equal(spendAmmunition(lost, 0), lost);
});

test('the likely ammunition of the bag comes first', () => {
  assert.deepEqual(possibleAmmunition(SHEET).map(({ title }) => title), ['Flèches', 'Corde']);
});
