import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  advisedProgression,
  PACT_MAGIC_FIELD,
  SLOT_PROGRESSION_FIELD,
  slotProgression,
  spellSlotField,
  spellSlotOverrideField,
  spellSlotRows,
  usesPactMagic,
  usualProgression,
  withSlotProgression,
} from './spellSlots';

describe('spellSlots', () => {
  test('should build ordinary spell slots and count spent slots when using spellcasting progression', () => {
    const rows = spellSlotRows({
      niveau: '5',
      [spellSlotField(1, 0)]: 'true',
      [spellSlotField(1, 1)]: 'false',
      [spellSlotField(2, 0)]: 'true',
    });

    assert.equal(rows.length, 9);
    assert.deepEqual(rows.slice(0, 4), [
      {
        spellLevel: 1, total: 4, defaultTotal: 4, spent: 1,
      },
      {
        spellLevel: 2, total: 3, defaultTotal: 3, spent: 1,
      },
      {
        spellLevel: 3, total: 2, defaultTotal: 2, spent: 0,
      },
      {
        spellLevel: 4, total: 0, defaultTotal: 0, spent: 0,
      },
    ]);
  });

  test('should use pact magic progression and slot overrides when pact magic is enabled', () => {
    const data = {
      niveau: '5',
      [PACT_MAGIC_FIELD]: 'true',
      [spellSlotField(3, 0)]: 'true',
      [spellSlotOverrideField(1)]: '2',
      [spellSlotOverrideField(2)]: 'invalid',
      [spellSlotOverrideField(3)]: '22',
      [spellSlotOverrideField(4)]: '-2',
    };
    const rows = spellSlotRows(data);

    assert.equal(usesPactMagic(data), true);
    assert.deepEqual(rows.slice(0, 5), [
      {
        spellLevel: 1, total: 2, defaultTotal: 0, spent: 0,
      },
      {
        spellLevel: 2, total: 0, defaultTotal: 0, spent: 0,
      },
      {
        spellLevel: 3, total: 20, defaultTotal: 2, spent: 1,
      },
      {
        spellLevel: 4, total: 0, defaultTotal: 0, spent: 0,
      },
      {
        spellLevel: 5, total: 0, defaultTotal: 0, spent: 0,
      },
    ]);
    assert.equal(usesPactMagic({ [PACT_MAGIC_FIELD]: true }), false);
  });
});

describe('slot progressions', () => {
  const totals = (niveau: number, progression: 'half' | 'third') => spellSlotRows({ niveau: String(niveau), [SLOT_PROGRESSION_FIELD]: progression }).map(({ total }) => total).filter(Boolean);

  test('a paladin starts at level 1 and gets slots half as fast', () => {
    assert.deepEqual([1, 2, 3, 5, 7, 13, 20].map((level) => totals(level, 'half')), [[2], [2], [3], [4, 2], [4, 3], [4, 3, 3, 1], [4, 3, 3, 3, 2]]);
  });

  test('a third of magic starts at level 3', () => {
    assert.deepEqual([2, 3, 4, 7, 13, 20].map((level) => totals(level, 'third')), [[], [2], [3], [4, 2], [4, 3, 2], [4, 3, 3, 1]]);
  });

  test('the class tells its usual progression, unless there are several', () => {
    const usual = (classe: string, subclass = '') => usualProgression({ classe, sous_classe: subclass });
    assert.deepEqual(['Paladin', 'Rôdeuse', 'Ranger 5', 'Occultiste', 'Magicienne', 'Barde', 'Barbare', 'Guerrier'].map((name) => usual(name)), ['half', 'half', 'half', 'pact', 'full', 'full', null, null]);
    assert.equal(usual('Guerrier', 'Chevalier occulte'), 'third');
    assert.equal(usual('Paladin 6 / Ensorceleur 2'), null);
  });

  test('the sheet only speaks up while nothing was chosen or typed', () => {
    const paladin = { classe: 'Paladin', niveau: '5' };
    assert.equal(advisedProgression(paladin), 'half');
    assert.equal(advisedProgression({ ...paladin, [spellSlotOverrideField(1)]: '3' }), null);
    assert.equal(advisedProgression({ classe: 'Magicien' }), null);
    for (const progression of ['full', 'half', 'pact'] as const) {
      const settled = withSlotProgression(paladin, progression);
      assert.equal(slotProgression(settled), progression);
      assert.equal(advisedProgression(settled), null);
    }
  });
});
