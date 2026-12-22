import assert from 'node:assert/strict';
import test from 'node:test';
import { castsSpells, groupSpellsByLevel, knownSpells } from './spellbook';
import {
  restoreSpellSlot, slotForSpell, spellSlotRows, spendSpellSlot,
} from './spellSlots';

test('lists the spells with their dice, those without a name included once they hold something', () => {
  const spells = knownSpells({
    sorts_lignes: '4',
    force: '16',
    sort1_nom: ' Boule de feu ',
    sort1_niveau: '3',
    sort1_jets: ['8d6+{{for}}', 'illisible'],
    sort1_concentration: 'true',
    sort2_notes: 'À nommer',
    sort4_combat: 'true',
  });
  assert.deepEqual(spells.map(({ row, title, level }) => [row, title, level]), [[0, 'Boule de feu', 3], [1, '', null]]);
  assert.deepEqual(spells[0].rolls, [{ expression: '8d6+3', name: '' }]);
  assert.equal(spells[0].concentration, true);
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
  assert.deepEqual(groupSpellsByLevel(knownSpells(data), slots).map(({ level, spells, slots: row }) => [level, spells.map(({ title }) => title), row?.total ?? null]), [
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

test('a spell takes the lowest slot left from its level up, and a spent slot can be given back', () => {
  let data = { niveau: '3' } as Record<string, unknown>;
  assert.equal(slotForSpell(data, 1)?.spellLevel, 1);
  for (let count = 0; count < 4; count += 1) data = spendSpellSlot(data, 1);
  assert.equal(slotForSpell(data, 1)?.spellLevel, 2);
  assert.equal(slotForSpell(data, 3), undefined);
  assert.equal(slotForSpell(restoreSpellSlot(data, 1), 1)?.spellLevel, 1);
  assert.equal(restoreSpellSlot({ niveau: '3' }, 2).emplacement_sort_2_1, undefined);
});
