import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addCharacter, emptyCollection, mergeCharacters, parseCollectionFile, withOlderShown,
} from './characterCollection';
import { isOlderVersion, withRowsShown } from './olderSheets';
import { parseSheet, serializeSheet } from './sheetSerializer';

/** Everything that a combat summary could leave out, in a sheet of the versions before 6.0. */
const LEFT_OUT = {
  nom_personnage: 'Kresk',
  arme1_nom: 'Pique',
  arme1_combat: 'true',
  arme2_nom: 'Dague',
  arme2_combat: 'false',
  arme2_replie: 'true',
  capacite1: 'Second souffle',
  capacite1_combat: 'false',
  capacite1_replie: 'true',
  sort1_nom: 'Bouclier',
  sort1_combat: 'false',
  sort1_replie: 'true',
  inventaire_lignes: '1',
  inventaire1_nom: 'Torche',
  inventaire1_combat: 'false',
};
const AWAY = ['arme2_combat', 'capacite1_combat', 'sort1_combat'];
/** The same file, as another version would have written it. */
const savedBy = (version: string | undefined, data: object = LEFT_OUT) => {
  const file = JSON.parse(serializeSheet(data as Record<string, unknown>));
  return JSON.stringify({ ...file, metadata: { ...file.metadata, version } });
};
const awayIn = (data: Record<string, unknown>) => AWAY.filter((field) => data[field] === 'false' || data[field.replace('combat', 'replie')] === 'true');

test('a file from before 6.0 opens with its weapons, features and spells in sight, and unfolded', () => {
  for (const version of ['1.0', '4.2.3', '5.2.0']) {
    const opened = parseSheet(savedBy(version));
    assert.deepEqual(awayIn(opened), [], version);
    // Nothing else moves: what was in the summary, and the bag, which hides nothing.
    assert.deepEqual([opened.arme1_combat, opened.arme2_nom, opened.inventaire1_combat], ['true', 'Dague', 'false']);
  }
  // The shapes before this one do not say their version.
  assert.deepEqual(awayIn(parseSheet(JSON.stringify(LEFT_OUT))), []);
  assert.deepEqual(awayIn(parseSheet(JSON.stringify({ version: '1.0', data: LEFT_OUT }))), []);
});

test('what was put away since then stays so, and a file written by hand means what it says', () => {
  for (const version of ['6.0.0', '6.2.0', '10.1.0', undefined]) assert.deepEqual(awayIn(parseSheet(savedBy(version))), AWAY, String(version));
  assert.deepEqual([isOlderVersion('5.2.0'), isOlderVersion('dev'), isOlderVersion(undefined)], [true, false, false]);
});

test('once saved, it is a file like any other: what is put away next is kept', () => {
  const opened = parseSheet(savedBy('5.2.0'));
  const again = parseSheet(serializeSheet({ ...opened, arme1_combat: 'false' }));
  assert.equal(again.arme1_combat, 'false');
  assert.deepEqual(awayIn(again), []);
});

test('a block that an older layout left out comes back when it holds something', () => {
  const layout = {
    top: ['header', 'caracteristiques'], left: ['combat'], right: ['equipement'], bottom: [],
  };
  const { tile_layout: shown } = withRowsShown({ ...LEFT_OUT, tile_layout: layout });
  assert.deepEqual(shown, { ...layout, left: ['combat', 'armes', 'capacites'], right: ['equipement', 'sorts'] });
  // Nothing to show: nothing to add.
  const empty = { nom_personnage: 'Vide', tile_layout: layout };
  assert.equal(withRowsShown(empty), empty);
});

test('the sheets of the browser are told by the date of their last change', () => {
  const collection = [['2026-12-20T10:00:00.000Z'], ['2026-12-23T10:00:00.000Z']].reduce((all, [updatedAt]) => {
    const next = addCharacter(all, { ...LEFT_OUT });
    const id = next.activeCharacterId!;
    return { ...next, characters: { ...next.characters, [id]: { ...next.characters[id], createdAt: '2026-12-01T10:00:00.000Z', updatedAt } } };
  }, emptyCollection());
  const shown = withOlderShown(collection);
  const [older, recent] = Object.values(shown.characters);
  assert.deepEqual([awayIn(older.data), awayIn(recent.data)], [[], AWAY]);
  assert.equal(older.updatedAt, '2026-12-20T10:00:00.000Z');
  // Done once and for all: nothing is written again the next time.
  assert.equal(withOlderShown(shown), shown);

  // A backup of all of them, from before 6.0: imported over the sheets that it holds, it brings no copy.
  const backup = JSON.stringify({ metadata: { type: 'collection', formatVersion: 1, version: '5.2.0' }, ...collection });
  const read = parseCollectionFile(backup);
  assert.deepEqual(Object.values(read.characters).map(({ data }) => awayIn(data)), [[], []]);
  assert.equal(mergeCharacters(read, parseCollectionFile(backup)), read);
});
