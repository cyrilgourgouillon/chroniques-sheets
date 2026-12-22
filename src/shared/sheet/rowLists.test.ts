import assert from 'node:assert/strict';
import test from 'node:test';
import { filledRows, withNewRow } from './rowLists';

test('shows the rows that hold something, and leaves blank ones out of sight', () => {
  const rows = filledRows({
    armes_lignes: '4', arme1_nom: ' Dague ', arme2_combat: 'true', arme2_replie: 'false', arme3_degats_de: '1d8', arme4_jets: [],
  }, 'armes');
  assert.deepEqual(rows, [{ row: 0, title: 'Dague' }, { row: 2, title: '' }]);
  assert.deepEqual(filledRows({ lien_magique2: 'Bague' }, 'liens_magiques'), [{ row: 1, title: 'Bague' }]);
  assert.deepEqual(filledRows({}, 'quetes'), []);
});

test('a new row goes after the last one, on a blank row before the list grows', () => {
  const first = withNewRow({}, 'armes', 'Épée');
  assert.deepEqual([first.row, first.data], [0, { arme1_nom: 'Épée' }]);

  const reused = withNewRow({ sorts_lignes: '3', sort1_nom: 'A', sort2_combat: 'false' }, 'sorts');
  assert.equal(reused.row, 1);
  assert.equal(reused.data.sorts_lignes, '3');
  // What an earlier row left behind does not come with it.
  assert.equal(reused.data.sort2_combat, undefined);

  const grown = withNewRow({ inventaire1_nom: 'Corde', inventaire1_quantite: '1' }, 'inventaire', 'Torche', 5);
  assert.equal(grown.row, 1);
  assert.deepEqual([grown.data.inventaire_lignes, grown.data.inventaire2_nom, grown.data.inventaire2_quantite], ['2', 'Torche', '5']);
  assert.equal(withNewRow({}, 'inventaire').data.inventaire1_quantite, '1');
});
