import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { withCondition } from '@/features/character/model';
import { getSheetChanges, withRounds, type SheetHistoryEntry } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import { describeAction, historyTitle } from './actionLine';
import { namedChanges } from './changeNames';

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
    assert.equal(historyTitle(entryOf({ arme1_nom: 'Dague' })), 'Dague');
    assert.equal(historyTitle(entryOf({ vitesse: '9 m', px: '300' })), 'Vitesse et PX');
    assert.equal(historyTitle(entryOf({ points_vie_actuel: '12', po: '3', niveau: '6' })), 'Niveau et 2 autres');
    assert.equal(historyTitle(entryOf({ arme1_replie: 'true' })), 'Modification de la fiche');
    assert.equal(historyTitle(entryOf({ niveau: '6' }, 'Remplacement de la fiche')), 'Remplacement de la fiche');
  });

  test('says what was done, and by how much, when it can be told', () => {
    const told = (changed: SheetData, action?: string) => {
      const { kind, title, delta } = describeAction({ ...entryOf(changed), mergeKey: action ? `action:${action}` : null });
      return [kind, title, delta].filter(Boolean).join(' | ');
    };
    assert.equal(told({ points_vie_actuel: '12' }), 'life | Dégâts | −8');
    assert.equal(told({ points_vie_actuel: '26', mort_echecs_1: '' }), 'life | Soins | +6');
    assert.equal(told({ points_vie_temp: '5' }), 'life | Points de vie temporaires | +5');
    // A level more is not a care.
    assert.equal(told({ points_vie_actuel: '26', points_vie_max: '48', niveau: '6' }), 'sheet | Niveau et 2 autres');
    assert.equal(told({ po: '3' }), 'bag | Bourse | −7 po');
    assert.equal(told({ po: '3', pa: '4' }), 'bag | Bourse');
    assert.equal(told({ px: '300' }), 'sheet | PX | +300');
    assert.equal(told({ capacite1_usages_depenses: '1' }), 'combat | Second souffle | −1');
    assert.equal(told({ tour: '3' }), 'combat | Tour');
    assert.equal(told({ points_vie_actuel: '42', des_vie: '5d8' }, 'long-rest'), 'life | Repos long');
    assert.equal(told({ mort_succes_1: 'true' }, 'death-save'), 'life | Sauvegarde contre la mort');
    assert.equal(told({ notes: 'Brok nous a trahis' }), 'story | Notes');
  });

  test('the states are a single list: what came, what left, and what is counted down', () => {
    const before = withRounds(withCondition(withCondition(sheet, 'poisoned', true), 'charmed', true), 'poisoned', 3);
    const after = withRounds(withCondition(withCondition(before, 'charmed', false), 'prone', true), 'poisoned', 2);
    const [{ subject, items = [] }, ...others] = namedChanges({
      id: '1', timestamp: 0, mergeKey: null, before, changes: getSheetChanges(before, after),
    });
    assert.deepEqual([subject, others.length], ['États', 0]);
    assert.deepEqual(items.map((item) => (item.sign === null ? `${item.was} → ${item.text}` : `${item.sign} ${item.text}`)).sort(), ['Empoisonné · 3 → Empoisonné · 2', '+ À terre', '− Charmé'].sort());
  });

  test('a long text is compared, a short one is not', () => {
    const text = namedChanges(entryOf({ notes: 'La piste du sceau mène à la Compagnie du Corbeau, au bout du port.' }))[0];
    assert.equal(text.isText, true);
    assert.equal(namedChanges(entryOf({ arme1_nom: 'Dague' }))[0].isText, false);
  });
});
