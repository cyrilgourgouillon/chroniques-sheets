import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  CLASS_FEATURES, INVENTORY, MAGIC_ITEMS, QUESTS, SPELLS, WEAPONS,
} from '@/shared/sheet/sheetLists';
import { appendRowForTarget } from './rowAddition';
import { isAddListKey } from './listTargets';

describe('rowAddition', () => {
  test('accepts only lists the sheet can append to', () => {
    assert.equal(isAddListKey('armes'), true);
    assert.equal(isAddListKey('inconnu'), false);
  });

  test('appends and fills a spell row without touching existing rows', () => {
    const before = { sorts_lignes: '2', sort1_nom: 'Bouclier', sort2_nom: 'Hâte' };
    const { data, addition } = appendRowForTarget(before, 'sorts', 'Boule de feu');

    assert.equal(data.sorts_lignes, '3');
    assert.equal(data.sort1_nom, 'Bouclier');
    assert.equal(data.sort2_nom, 'Hâte');
    assert.equal(data.sort3_nom, 'Boule de feu');
    assert.equal(addition.row, 2);
    assert.equal(addition.focusField, SPELLS.field(2, 'nom'));
    assert.deepEqual(before, { sorts_lignes: '2', sort1_nom: 'Bouclier', sort2_nom: 'Hâte' });
  });

  test('appends an inventory quantity together with its name', () => {
    const { data, addition } = appendRowForTarget({}, 'inventaire', 'Potion', 3);
    assert.equal(data.inventaire_lignes, '2');
    assert.equal(data.inventaire2_nom, 'Potion');
    assert.equal(data.inventaire2_quantite, '3');
    assert.equal(addition.focusField, INVENTORY.field(1, 'nom'));
  });

  test('uses the canonical field names for weapons, features, magic links and quests', () => {
    const cases = [
      ['armes', WEAPONS.field(6, 'nom')],
      ['capacites', CLASS_FEATURES.field(8)],
      ['liens_magiques', MAGIC_ITEMS.field(3)],
      ['quetes', QUESTS.field(2, 'titre')],
    ] as const;

    cases.forEach(([key, focusField]) => {
      const { addition } = appendRowForTarget({}, key, 'Nouveau');
      assert.equal(addition.focusField, focusField);
      assert.equal(addition.fields[focusField], 'Nouveau');
    });
  });

  test('does not create an empty title key when no prefill is supplied', () => {
    const { data, addition } = appendRowForTarget({}, 'quetes', '');
    assert.deepEqual(addition.fields, {});
    assert.equal(data[QUESTS.field(2, 'titre')], undefined);
  });
});
