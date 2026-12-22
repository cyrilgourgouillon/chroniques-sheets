import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { getSheetChanges, type SheetHistoryEntry } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import { historyTitle, namedChanges } from './changeNames';

const sheet: SheetData = {
  niveau: '5',
  points_vie_actuel: '20',
  points_vie_temp: '',
  arme1_nom: 'Rapière',
  arme1_degats_de: '1d8',
  arme1_degats: '1d8 perforant',
  capacite1: 'Second souffle',
  capacite1_usages_max: '2',
  po: '10',
};

const entryOf = (changed: SheetData, label?: string): SheetHistoryEntry<SheetData> => ({
  id: '1', timestamp: 0, mergeKey: null, label, before: sheet, changes: getSheetChanges(sheet, { ...sheet, ...changed }),
});
const lines = (changed: SheetData) => namedChanges(entryOf(changed)).map(({
  subject, detail, before, after,
}) => [subject, detail, before, after].filter((part) => part !== undefined).join(' | '));

describe('history names', () => {
  test('a field has the name it has on the sheet', () => {
    assert.deepEqual(lines({ points_vie_actuel: '12', po: '' }), ['Points de vie | 20 | 12', 'PO | 10 | 0']);
    assert.deepEqual(lines({ save_sagesse: 'true', perception: 'true' }), ['Sagesse | Sauvegarde | Non | Oui', 'Perception | Maîtrise | Non | Oui']);
  });

  test('a row has its own, and what older versions read is left out', () => {
    assert.deepEqual(lines({ arme1_degats_de: '2d6', arme1_degats: '2d6 perforant' }), ['Rapière | Dés de dégâts | 1d8 | 2d6']);
    assert.deepEqual(lines({ arme1_caracteristique: 'dexterite' }), ['Rapière | Caractéristique |  | Dextérité']);
    assert.deepEqual(lines({ capacite1_usages_depenses: '1' }), ['Second souffle | 2 / 2 | 1 / 2']);
  });

  test('boxes that count together make one change', () => {
    assert.deepEqual(lines({ mort_echecs_1: 'true', mort_echecs_2: 'true' }), ['Jets de sauvegarde contre la mort, échecs | 0 | 2']);
  });

  test('nothing is said of what does not show', () => {
    assert.deepEqual(lines({ points_vie_temp: '0', arme1_replie: 'true' }), []);
  });

  test('an action is called after what it changed', () => {
    assert.equal(historyTitle(entryOf({ points_vie_actuel: '12' })), 'Points de vie');
    assert.equal(historyTitle(entryOf({ points_vie_actuel: '12', po: '3' })), 'Points de vie et PO');
    assert.equal(historyTitle(entryOf({ points_vie_actuel: '12', po: '3', niveau: '6' })), 'Niveau et 2 autres');
    assert.equal(historyTitle(entryOf({ arme1_replie: 'true' })), 'Modification de la fiche');
    assert.equal(historyTitle(entryOf({ niveau: '6' }, 'Remplacement de la fiche')), 'Remplacement de la fiche');
  });
});
