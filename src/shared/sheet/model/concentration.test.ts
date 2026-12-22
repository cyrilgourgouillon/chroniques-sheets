import assert from 'node:assert/strict';
import test from 'node:test';
import {
  afterConcentrationSave, concentrateOn, concentrationDifficulty, concentrationSpell, endConcentration, pendingConcentrationSave,
} from './concentration';
import { changeHitPoints } from './hitPoints';

const SHEET = { points_vie_actuel: '30', points_vie_max: '40', points_vie_temp: '4' };

test('the saving throw asks for 10, or half the damage when it is more', () => {
  assert.deepEqual([1, 19, 20, 22, 25, 90].map(concentrationDifficulty), [10, 10, 10, 11, 12, 30]);
});

test('damage puts the spell at risk, even what the temporary points absorb', () => {
  const held = concentrateOn(SHEET, 'Bénédiction');
  assert.equal(pendingConcentrationSave(held), null);
  assert.equal(pendingConcentrationSave(changeHitPoints(held, 'damage', 3)), 10);
  assert.equal(pendingConcentrationSave(changeHitPoints(changeHitPoints(held, 'damage', 24), 'damage', 2)), 12);
  assert.equal(pendingConcentrationSave(changeHitPoints(held, 'heal', 24)), null);
  // Without a spell, damage writes nothing more on the sheet.
  assert.deepEqual(Object.keys(changeHitPoints(SHEET, 'damage', 24)).sort(), Object.keys(SHEET).sort());
});

test('the spell is held or lost with the saving throw, and lost when the character falls', () => {
  const shaken = changeHitPoints(concentrateOn(SHEET, 'Bénédiction'), 'damage', 24);
  assert.equal(concentrationSpell(afterConcentrationSave(shaken, 12)), 'Bénédiction');
  assert.equal(pendingConcentrationSave(afterConcentrationSave(shaken, 12)), null);
  assert.equal(concentrationSpell(afterConcentrationSave(shaken, 11)), '');
  assert.equal(concentrationSpell(afterConcentrationSave(shaken)), 'Bénédiction');
  assert.equal(concentrationSpell(changeHitPoints(shaken, 'damage', 99)), '');
});

test('one spell at a time, and nothing is left once it ends', () => {
  const shaken = changeHitPoints(concentrateOn(SHEET, 'Bénédiction'), 'damage', 24);
  const other = concentrateOn(shaken, 'Vol');
  assert.equal(concentrationSpell(other), 'Vol');
  assert.equal(pendingConcentrationSave(other), null);
  assert.deepEqual(endConcentration(concentrateOn(SHEET, 'Vol')), SHEET);
  assert.equal(endConcentration(SHEET), SHEET);
});
