import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { charactersOfSheets } from './sheets';

const former = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
/** A storage that can only be read: anything else would throw. */
const store = (raw: string | null) => Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => (key === 'perso_characters' ? raw : null) } });
afterEach(() => { if (former) Object.defineProperty(globalThis, 'localStorage', former); });

const entry = (data: object) => ({ id: 'x', createdAt: '2026-12-30T10:00:00.000Z', data });

test('the characters of Sheets are there with their face, and nothing else of their sheet', () => {
  store(JSON.stringify({
    schemaVersion: 1,
    characters: {
      a: entry({
        nom_personnage: 'Kaela', classe: 'Guerrière', niveau: '5', avatar_gender: 'female', avatar_race: 'elf', avatar_mood: 'frown', notes: 'Un secret.', points_vie_actuel: '3',
      }),
      b: entry({}),
      c: entry({ niveau: '3' }),
    },
  }));
  const [kaela, ...others] = charactersOfSheets('fr');
  assert.deepEqual(others, []);
  assert.deepEqual([kaela.fields.nom_personnage, kaela.fields.espece, kaela.fields.avatar_mood], ['Kaela', 'Elfe', 'frown']);
  assert.ok(!('notes' in kaela.fields) && !('points_vie_actuel' in kaela.fields));
});

test('a browser without Sheets, or a storage that nobody can read, has nobody', () => {
  for (const raw of [null, '', '{', 'null', '[]', '{"characters":7}']) {
    store(raw);
    assert.deepEqual(charactersOfSheets('fr'), [], String(raw));
  }
});
