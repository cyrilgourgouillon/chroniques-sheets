import assert from 'node:assert/strict';
import test from 'node:test';
import { spellSlotRows } from '../../magic/model/index';
import {
  castsSpells, combatFeatures, combatItems, combatSpells, combatWeapons, groupSpellsByLevel,
} from './combatEntries';

test('lists named weapons unless they were left out of the summary', () => {
  const weapons = combatWeapons({
    armes_lignes: '4',
    force: '16',
    arme1_nom: ' Épée longue ',
    arme1_degats_de: '1d8',
    arme1_type_degats: 'tranchant',
    arme1_caracteristique: 'force',
    arme1_notes: '  - Polyvalente',
    arme1_jets: ['1d4+1', 'illisible', { name: 'Étincelle', expression: '2d6' }],
    arme2_nom: 'Dague',
    arme2_combat: 'false',
    arme3_combat: 'true',
    arme4_nom: 'Filet',
    arme4_combat: 'true',
  });
  assert.deepEqual(weapons.map(({ row, name, damage }) => [row, name, damage]), [[0, 'Épée longue', '1d8+3'], [3, 'Filet', null]]);
  assert.deepEqual(weapons[0].rolls, [{ expression: '1d4+1', name: '' }, { expression: '2d6', name: 'Étincelle' }]);
  assert.equal(weapons[0].description, '  - Polyvalente');
  assert.equal(weapons[0].attackBonus, 3);
});

test('tells how each feature comes back', () => {
  const [rested, partial, innate] = combatFeatures({
    capacites_lignes: '3',
    capacite1: 'Second souffle',
    capacite1_repos_court: 'true',
    capacite2: 'Ki',
    capacite2_recup_court: 'partial',
    capacite2_recup_court_quantite: '2',
    capacite2_recup_long: 'none',
    capacite3: 'Vision dans le noir',
    capacite3_innee: 'true',
  });
  assert.deepEqual(rested.recovery, [{ labelKey: 'shortRest', amount: null }]);
  assert.deepEqual(partial.recovery, [{ labelKey: 'shortRest', amount: 2 }]);
  assert.equal(innate.innate, true);
});

test('keeps the bag out of the fight, except checked items and those with dice', () => {
  const items = combatItems({
    inventaire_lignes: '5',
    inventaire1_nom: 'Corde',
    inventaire2_nom: 'Potion de soins',
    inventaire2_jets: ['2d4+2'],
    inventaire3_nom: 'Grenade',
    inventaire3_jets: [{ name: 'Souffle', expression: '3d6' }],
    inventaire3_combat: 'false',
    inventaire4_nom: 'Torche',
    inventaire4_combat: 'true',
    inventaire5_nom: 'Rations',
    inventaire5_jets: [''],
  });
  assert.deepEqual(items.map(({ name, rolls }) => [name, rolls.length]), [['Potion de soins', 1], ['Torche', 0]]);
});

test('groups spells with the slots of their level, cantrips first and unknown levels last', () => {
  const data = {
    niveau: '3',
    sorts_lignes: '4',
    sort1_nom: 'Bouclier',
    sort1_niveau: '1',
    sort2_nom: 'Mystère',
    sort3_nom: 'Rayon de givre',
    sort3_niveau: '0',
    sort4_nom: 'Sommeil',
    sort4_niveau: '1',
  };
  const slots = spellSlotRows(data).filter(({ total }) => total > 0);
  const groups = groupSpellsByLevel(combatSpells(data), slots);
  assert.deepEqual(groups.map(({ level, spells, slots: row }) => [level, spells.map(({ name }) => name), row?.total ?? null]), [
    [0, ['Rayon de givre'], null],
    [1, ['Bouclier', 'Sommeil'], 4],
    [2, [], 2],
    [null, ['Mystère'], null],
  ]);
  assert.deepEqual(groupSpellsByLevel([], slots).map(({ level }) => level), [1, 2]);
});

test('recognises a spellcaster by what the player entered, not by the default slots', () => {
  assert.equal(castsSpells({ niveau: '5', classe: 'Barbare' }), false);
  assert.equal(castsSpells({ sort1_nom: 'Lumière' }), true);
  assert.equal(castsSpells({ caracteristique_incantation: 'sagesse' }), true);
  assert.equal(castsSpells({ emplacement_sort_1_1: 'true' }), true);
  assert.equal(castsSpells({ emplacement_sort_1_1: 'false', emplacements_sorts_niveau_1: '' }), false);
  assert.equal(castsSpells({ emplacements_sorts_niveau_2: '3' }), true);
});
