import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { withCompanion } from '@/shared/sheet/companions';
import type { SheetData } from '@/shared/sheet/types';
import { installDom } from '@/test/dom';
import {
  isWorthKeeping, keepInAlbum, keepsakeOf, LONGEST_ALBUM, readAlbum, readKeepsake, removeFromAlbum, withPage, type AlbumPage,
} from './album';
import { emptySession, type SessionStats } from './sessionStats';
import {
  currentSession, forgetSessions, readSession, readStoredSession, writeSession,
} from './sessionStore';

installDom();
const HOUR = 3_600_000;
const KAELA: SheetData = {
  nom_personnage: 'Kaela', classe: 'Guerrière', niveau: '5', points_vie_max: '42', points_vie_actuel: '3', avatar_mood: 'smile', notes: 'Ne rien dire à Brok.',
};
const played = (startedAt: number, more: Partial<SessionStats> = {}): SessionStats => ({
  ...emptySession(startedAt), updatedAt: startedAt + HOUR, rolls: 20, triumphs: 2, ...more,
});
const page = (startedAt: number, more: Partial<SessionStats> = {}): AlbumPage => ({ stats: played(startedAt, more), ...keepsakeOf(KAELA) });

beforeEach(() => localStorage.clear());

test('a page tells who was there, and nothing else of the sheet', () => {
  const { who, party } = keepsakeOf(withCompanion(KAELA, { nom_personnage: 'Brok', avatar_race: 'dwarf', notes: 'Rien.' }));
  assert.deepEqual(who, {
    nom_personnage: 'Kaela', classe: 'Guerrière', niveau: '5', points_vie_max: '42', avatar_mood: 'smile',
  });
  assert.deepEqual(party, [{ nom_personnage: 'Brok', avatar_race: 'dwarf' }]);
});

test('the session in progress remembers its table for the day when it is over', () => {
  writeSession('a', played(0), keepsakeOf(KAELA));
  assert.deepEqual(readSession('a'), played(0));
  assert.deepEqual(readKeepsake(readStoredSession('a')), keepsakeOf(KAELA));
  // One that was counted by an earlier version does not know.
  writeSession('b', played(0));
  assert.equal(readKeepsake(readStoredSession('b')), null);
  const before = readSession('a');
  assert.equal(currentSession(before, 4 * HOUR), before);
  assert.notEqual(currentSession(before, 7 * HOUR), before);
});

test('the album is read as it was written, the latest first, and each session once', () => {
  [1, 3, 2, 3].forEach((day) => keepInAlbum('a', page(day * 24 * HOUR)));
  assert.deepEqual(readAlbum('a').map(({ stats }) => stats.startedAt / HOUR / 24), [3, 2, 1]);
  assert.deepEqual(readAlbum('a')[0], page(3 * 24 * HOUR));
  assert.deepEqual(readAlbum('b'), []);
  assert.deepEqual(removeFromAlbum('a', page(2 * 24 * HOUR)).map(({ stats }) => stats.startedAt / HOUR / 24), [3, 1]);
  const full = Array.from({ length: LONGEST_ALBUM }, (_, day) => page((day + 10) * 24 * HOUR)).reduce<AlbumPage[]>(withPage, []);
  const [newest, ...others] = withPage(full, page(1000 * 24 * HOUR));
  assert.deepEqual([newest.stats.startedAt, others.length], [1000 * 24 * HOUR, LONGEST_ALBUM - 1]);
});

test('a few dice rolled at home are not a session', () => {
  assert.equal(isWorthKeeping(played(0, { rolls: 1, updatedAt: 60_000 })), false);
  assert.equal(isWorthKeeping(played(0, { rolls: 1, fights: 1, updatedAt: 60_000 })), true);
  assert.equal(isWorthKeeping(played(0, { rolls: 5, updatedAt: 60_000 })), true);
  assert.equal(isWorthKeeping(played(0, { rolls: 1 })), true);
  keepInAlbum('a', page(0, { rolls: 1, updatedAt: 60_000 }));
  assert.deepEqual(readAlbum('a'), []);
});

test('whatever is stored, an album comes out of it, and it leaves with its character', () => {
  for (const raw of ['', '{', 'null', '7', '[null, 7, {}, {"stats": {"startedAt": "hier"}, "who": {}}]']) {
    localStorage.setItem('chroniques-album:a', raw);
    assert.deepEqual(readAlbum('a'), [], raw);
  }
  keepInAlbum('a', page(0));
  keepInAlbum('b', page(0));
  localStorage.setItem('perso_characters', '{}');
  forgetSessions(['b']);
  assert.deepEqual(Object.keys(localStorage).sort(), ['chroniques-album:b', 'perso_characters']);
});
