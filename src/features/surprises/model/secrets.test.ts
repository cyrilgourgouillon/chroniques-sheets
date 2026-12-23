import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clueAt } from '@/features/collection/model/clues';
import { EVENT_KEEPSAKES, WORD_KEEPSAKES } from '@/features/collection/model/keepsakes';
import { RUMOURS } from './rumours';
import { readSecretWord } from './words';

const keepsakeOf = (text: string) => readSecretWord(text)?.keepsake;

test('a secret word is read whole, whatever its capitals and its punctuation', () => {
  for (const [text, keepsake] of [
    ['miaou', 'meow'], ['Pss, pss, pss', 'meow'], ['pspsps', 'meow'], ['ABRACADABRA !', 'abracadabra'], ['taverne', 'tavern'], ['mimic', 'mimic'], ['tricher', 'cheat'], ['Dracarys', 'dracarys'], ['nox', 'nox'], ['mellon', 'mellon'], ['Yeepee !', 'yeepee'], ['42', 'answer'], ['Pixel !', 'dog'],
  ]) assert.equal(keepsakeOf(text), keepsake, text);
  assert.deepEqual(readSecretWord('lumos'), { keepsake: 'nox', isLumos: true });
  for (const text of ['', 'gg', 'yee', 'pixels', 'pixel art', 'miaous', 'pss', '142', 'taverniers', 'p'.repeat(4000)]) assert.equal(keepsakeOf(text), undefined, text.slice(0, 20));
});

test('the race only starts on a cry, with its three exclamation marks', () => {
  for (const text of ['fuyez !!!', 'Fuyez!!!', ' FUYEZ  !!! ', 'run!!!']) assert.equal(keepsakeOf(text), 'race', text);
  for (const text of ['fuyez', 'fuyez !', 'fuyez !!', 'fuyez !!!!', 'fuyez ?!!', 'vous fuyez !!!', 'fuyez pauvres fous !!!']) assert.equal(keepsakeOf(text), undefined, text);
});

test('the door tells of each secret still hidden, then has nothing left to say', () => {
  const hidden = [...WORD_KEEPSAKES, ...EVENT_KEEPSAKES];
  const clues = hidden.map((_, turn) => {
    const clue = clueAt({}, turn);
    assert.ok(clue);
    assert.doesNotMatch(clue.fr, /\bchats?\b/i);
    assert.doesNotMatch(clue.en, /\bcats?\b/i);
    return clue.fr;
  });
  assert.equal(new Set(clues).size, hidden.length);
  const memory = { on: '2026-12-22T00:00:00.000Z', who: '' };
  const allButOne = Object.fromEntries(hidden.slice(1).map((keepsake) => [keepsake, memory]));
  assert.equal(clueAt(allButOne, 7)?.fr, clues[0]);
  assert.equal(clueAt({ ...allButOne, [hidden[0]]: memory }, 7), null);
});

test('no rumour is told twice', () => {
  assert.equal(new Set(RUMOURS.map(({ fr }) => fr)).size, RUMOURS.length);
  assert.equal(new Set(RUMOURS.map(({ en }) => en)).size, RUMOURS.length);
});
