import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  introduced, MAX_COMPANIONS, nameOf, readCompanions, withCompanion, withoutCompanion,
} from './companions';
import { coerceFieldValues, parseSheet, serializeSheet } from './model';
import type { SheetData } from './types';

const BROK = {
  nom_personnage: 'Brok', classe: 'Guerrier', niveau: '5', espece: 'Nain', avatar_race: 'dwarf', avatar_beard_style: 'braided',
};
const HESPER = {
  nom_personnage: 'Hesper', classe: 'Magicienne', avatar_hat_style: 'wizard', avatar_glasses: 'sun',
};
const names = (data: SheetData) => readCompanions(data).map(nameOf);

test('friends sit down in order, and one who comes back only changes clothes', () => {
  const table = [BROK, HESPER].reduce(withCompanion, { nom_personnage: 'Isolde' } as SheetData);
  assert.deepEqual(readCompanions(table), [BROK, HESPER]);
  const changed = withCompanion(table, { nom_personnage: ' brok ', avatar_race: 'dwarf', niveau: '6' });
  assert.deepEqual(readCompanions(changed), [{ nom_personnage: 'brok', niveau: '6', avatar_race: 'dwarf' }, HESPER]);
  // Nothing is left of who leaves, nor of the list once everybody has.
  assert.deepEqual(names(withoutCompanion(table, 0)), ['Hesper']);
  assert.deepEqual([1, 0].reduce(withoutCompanion, table), { nom_personnage: 'Isolde' });
});

test('only who they are comes along: neither their notes nor their theme', () => {
  const sheet = {
    ...BROK, notes: 'Isolde ment', theme: 'eclipse', jeu_de_des: 'eclipse', po: '300', quete1_titre: 'Trahir Isolde', points_vie_actuel: '0',
  };
  assert.deepEqual(introduced(sheet), BROK);
  assert.deepEqual(readCompanions(withCompanion({}, sheet)), [BROK]);
  assert.equal(nameOf(introduced({ nom_personnage: 'x'.repeat(5000) })).length, 60);
});

test('the table is never overcrowded', () => {
  const crowd = Array.from({ length: MAX_COMPANIONS + 3 }, (_, index) => ({ nom_personnage: `Ami ${index}` }));
  const table = crowd.reduce(withCompanion, {} as SheetData);
  assert.equal(names(table).length, MAX_COMPANIONS);
  assert.equal(names(withCompanion(table, { nom_personnage: 'ami 2', classe: 'Barde' })).length, MAX_COMPANIONS);
  assert.equal(readCompanions(withCompanion(table, { nom_personnage: 'ami 2', classe: 'Barde' }))[2].classe, 'Barde');
});

test('they are saved with the sheet, which says nothing of them when there is nobody', () => {
  const table = [BROK, HESPER].reduce(withCompanion, { nom_personnage: 'Isolde' } as SheetData);
  const file = serializeSheet(table);
  assert.deepEqual(JSON.parse(file).companions.map(({ nom }: { nom: string }) => nom), ['Brok', 'Hesper']);
  assert.equal(JSON.parse(file).other, undefined);
  assert.deepEqual(readCompanions(parseSheet(file)), [BROK, HESPER]);
  assert.equal('companions' in JSON.parse(serializeSheet({ nom_personnage: 'Isolde' })), false);
  // Written by hand, the same name twice is one friend, and a line without a name is nobody.
  const byHand = parseSheet(JSON.stringify({ character: {}, companions: [{ nom: 'Brok' }, { classe: 'Barde' }, { nom: 'brok ', classe: 'Moine' }, { nom: 'Hesper' }] }));
  assert.deepEqual(names(byHand), ['Brok', 'Hesper']);
  // A version that does not know them keeps every field: nothing but text.
  assert.deepEqual(coerceFieldValues(table), table);
});
