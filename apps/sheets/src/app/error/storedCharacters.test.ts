import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import { COLLECTION_KEY, parseCollectionFile, LEGACY_SHEET_KEY } from '@/shared/sheet/model';
import { backupFile, storedCharacters } from './storedCharacters';

const KAELA = '11111111-1111-4111-8111-111111111111';
const ORIN = '22222222-2222-4222-8222-222222222222';
const values = new Map<string, string>();
let blocked = false;
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key: string) => {
      if (blocked) throw new DOMException('denied', 'SecurityError');
      return values.get(key) ?? null;
    },
  },
});

const entry = (id: string, data: unknown) => ({
  id, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z', data,
});
const collection = {
  schemaVersion: 1,
  activeCharacterId: KAELA,
  characters: {
    [KAELA]: entry(KAELA, { nom_personnage: 'Kaela', classe: 'Guerrière', niveau: '5' }),
    [ORIN]: entry(ORIN, { nom_personnage: 'Orin' }),
  },
  routeAliases: { kaela: KAELA, kaela2: ORIN },
};

beforeEach(() => { values.clear(); blocked = false; });

test('lists the characters, and tells the one the address points to', () => {
  values.set(COLLECTION_KEY, JSON.stringify(collection));
  const open = (hash: string) => storedCharacters(hash).filter(({ isOpen }) => isOpen).map(({ label }) => label);
  assert.deepEqual(storedCharacters('').map(({ label, detail, path }) => [label, detail, path]), [
    ['Kaela', 'Guerrière de niveau 5', '/characters/kaela'],
    ['Orin', '', '/characters/kaela2'],
  ]);
  assert.deepEqual(open('#/characters/kaela2/combat'), ['Orin']);
  assert.deepEqual(open('#/characters/kaela'), ['Kaela']);
  assert.deepEqual(open(`#/personnages/${ORIN}`), ['Orin']);
  // Before the app has chosen an address, it is the last one used.
  assert.deepEqual(open('#/'), ['Kaela']);
});

test('gives a backup the file menu can import', () => {
  values.set(COLLECTION_KEY, JSON.stringify(collection));
  const backup = backupFile();
  assert.equal(backup?.name, 'chroniques-sauvegarde.json');
  assert.deepEqual(parseCollectionFile(backup!.contents).characters, collection.characters);
});

test('never fails on what the browser holds', () => {
  assert.deepEqual(storedCharacters(''), []);
  assert.equal(backupFile(), null);

  values.set(COLLECTION_KEY, '{ nope');
  assert.deepEqual(storedCharacters(''), []);
  assert.deepEqual(backupFile(), { contents: '{ nope', name: 'fiche-secours.json' });

  values.set(COLLECTION_KEY, JSON.stringify({ characters: { a: null, b: { data: 4 }, c: { data: { nom_personnage: { x: 1 }, niveau: [] } } } }));
  assert.deepEqual(storedCharacters('#/characters/').map(({ id }) => id), ['c']);

  values.delete(COLLECTION_KEY);
  values.set(LEGACY_SHEET_KEY, '{"nom_personnage":"Kaela"}');
  assert.equal(backupFile()?.contents, '{"nom_personnage":"Kaela"}');

  blocked = true;
  assert.deepEqual(storedCharacters(''), []);
  assert.equal(backupFile(), null);
});
