import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawGuest } from '@chroniques/portrait/crowd';
import { settle } from './people';
import {
  EMPTY_SHELF, keep, letGo, readBackup, readShelf, renameFolder, restore, update, writeBackup,
} from './shelf';

const NOW = new Date('2026-12-30T10:00:00Z');
const somebody = (folder = '') => ({ ...settle(drawGuest({ language: 'fr' })), folder });

test('a backup brings everybody back in an empty browser', () => {
  const people = [somebody('Le port'), somebody()];
  const shelf = people.reduce(keep, EMPTY_SHELF);
  const read = readBackup(JSON.parse(writeBackup(shelf, NOW)));
  assert.deepEqual(read, people);
  const { shelf: again, added, known } = restore(EMPTY_SHELF, read ?? []);
  assert.deepEqual([again.people, again.isChanged, added, known], [people, false, 2, 0]);
});

test('restoring never replaces somebody who has changed since', () => {
  const [one, other] = [somebody(), somebody()];
  const file = readBackup(JSON.parse(writeBackup([one, other].reduce(keep, EMPTY_SHELF), NOW))) ?? [];
  const changed = { ...one, folder: 'La taverne' };
  const { shelf, added, known } = restore(keep(EMPTY_SHELF, changed), file);
  assert.deepEqual([shelf.people, added, known, shelf.isChanged], [[changed, other], 1, 1, true]);
});

test('only a file of Portraits is a backup', () => {
  for (const file of [null, [], 'x', {}, { application: 'chroniques-sheets', people: [] }, { application: 'chroniques-portraits' }]) assert.equal(readBackup(file), null);
});

test('any change asks for a new backup, and an empty shelf for none', () => {
  const one = somebody('Le port');
  const saved = { ...keep(EMPTY_SHELF, one), savedAt: NOW.getTime(), isChanged: false };
  assert.equal(update(saved, { ...one, folder: 'Le phare' }).isChanged, true);
  assert.equal(update(saved, somebody()), saved);
  assert.equal(keep(saved, one), saved);
  assert.deepEqual(renameFolder(saved, 'Le port', 'Les docks').people.map(({ folder }) => folder), ['Les docks']);
  assert.deepEqual([letGo(saved, one.id).people, letGo(saved, one.id).isChanged], [[], false]);
});

test('whatever was stored, a shelf comes out of it', () => {
  assert.deepEqual([null, 'x', { people: 'x' }].map(readShelf), Array(3).fill(EMPTY_SHELF));
  const one = somebody();
  assert.deepEqual(readShelf({ people: [one], savedAt: 'hier' }), { people: [one], savedAt: null, isChanged: true });
});
