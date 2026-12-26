import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clueAt } from '@/features/collection/model/clues';
import { EVENT_KEEPSAKES, WORD_KEEPSAKES } from '@/features/collection/model/keepsakes';
import { collection } from '@/shared/i18n/messages/collection';
import { settings } from '@/shared/i18n/messages/settings';
import { THEMES } from '@/shared/theme';
import { insultFor } from './insults';
import { RITUAL, RUMOURS, tellsRitual } from './rumours';
import { isInsistent, readSecretWord } from './words';

const keepsakeOf = (text: string) => readSecretWord(text)?.keepsake;

test('no theme has the name of a secret word: the search would whisper it', () => {
  THEMES.forEach(({ labelKey }) => Object.values({ ...collection, ...settings }[labelKey]).forEach((name) => assert.equal(readSecretWord(name), null, name)));
});

test('a secret word is read whole, whatever its capitals and its punctuation', () => {
  for (const [text, keepsake] of [
    ['miaou', 'meow'], ['Pss, pss, pss', 'meow'], ['pspsps', 'meow'], ['ABRACADABRA !', 'abracadabra'], ['taverne', 'tavern'], ['mimic', 'mimic'], ['tricher', 'cheat'], ['Dracarys', 'dracarys'], ['nox', 'nox'], ['mellon', 'mellon'], ['Yeepee !', 'yeepee'], ['42', 'answer'], ['Pixel !', 'dog'], ['insulte', 'insult'], ['Insulte-moi !', 'insult'], ['insult me', 'insult'], ['d0', 'nothing'], ['0D20', 'nothing'],
  ]) assert.equal(keepsakeOf(text), keepsake, text);
  assert.deepEqual(readSecretWord('lumos'), { keepsake: 'nox', isLumos: true });
  for (const text of ['', 'gg', 'yee', 'pixels', 'pixel art', 'miaous', 'pss', '142', 'taverniers', 'insultes', 'd20', '10d6', 'p'.repeat(4000)]) assert.equal(keepsakeOf(text), undefined, text.slice(0, 20));
});

test('the die of the last line is found by whoever goes and looks for it, in their own words, those of before included', () => {
  for (const text of ['lire dans la marge', 'Lire la marge !', 'regarder dans les marges', 'read the margin', 'look in the margin', 'fouiller sous la poussière', 'Fouiller en dessous de la poussière', 'fouiller au fond du tiroir', 'fouille la poussière !', 'dig under the dust', 'look at the bottom of the drawer']) assert.equal(keepsakeOf(text), 'forgotten', text);
  for (const text of ['???', 'marge', 'lire', 'lire le grimoire', 'margin', 'poussière', 'fouiller', 'fouiller le coffre', 'un tiroir', 'dust']) assert.equal(keepsakeOf(text), undefined, text);
});

test('all of the dice come to whoever says so, in a few words of their own', () => {
  for (const text of ['Every one of them.', 'every single one of them', 'All of them!', 'all the dice', 'roll them all', 'throw all my dice', 'Tous les dés', 'tous mes dés !', 'Tous, sans exception', 'tous autant qu’ils sont', 'lance tous les dés', 'lancez-les tous', 'jette-les tous']) assert.equal(keepsakeOf(text), 'everyDie', text);
  for (const text of ['tous', 'all', 'every', 'dés', 'jeux de dés', 'tous les sorts', 'all the spells', 'lancer', 'lance']) assert.equal(keepsakeOf(text), undefined, text);
});

test('a tower comes to whoever wants to pile dice up, and to nobody else', () => {
  for (const text of ['Tour de dés', 'la tour de dé', 'empiler', 'Empiler les dés !', 'empilez des dés', 'dice tower', 'The dice tower', 'stack', 'stack the dice', 'stack dice']) assert.equal(keepsakeOf(text), 'tower', text);
  for (const text of ['tour', 'tours', 'tour suivant', 'tour de guet', 'dés', 'pile', 'empilement', 'tower', 'dice', 'stacks', 'stack the coins']) assert.equal(keepsakeOf(text), undefined, text);
});

test('an exclamation mark asks for the word itself, and says nothing of what is not one', () => {
  for (const text of ['pixel!', 'Taverne !', '42 !', 'tour de dés !', 'all of them!', 'fuyez !!!']) assert.equal(isInsistent(text), true, text);
  for (const text of ['pixel', 'taverne', 'épée !', 'fuyez !', '!', '', 'pixel ! art']) assert.equal(isInsistent(text), false, text);
});

test('the race only starts on a cry, with its three exclamation marks', () => {
  for (const text of ['fuyez !!!', 'Fuyez!!!', ' FUYEZ  !!! ', 'run!!!']) assert.equal(keepsakeOf(text), 'race', text);
  for (const text of ['fuyez', 'fuyez !', 'fuyez !!', 'fuyez !!!!', 'fuyez ?!!', 'vous fuyez !!!', 'fuyez pauvres fous !!!']) assert.equal(keepsakeOf(text), undefined, text);
});

test('the door tells of each secret still hidden, then has nothing left to say', () => {
  // The ritual is told in other words, and only now and then.
  const hidden = [...WORD_KEEPSAKES, ...EVENT_KEEPSAKES].filter((keepsake) => keepsake !== 'ritual');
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

test('the bard goes for the lowest ability, and never runs out of verses', () => {
  const sheet = {
    force: '16', dexterite: '14', constitution: '12', intelligence: '10', sagesse: '12', charisme: '8',
  };
  const songs = Array.from({ length: 8 }, (_, turn) => insultFor(sheet, turn));
  assert.equal(new Set(songs.map(({ fr }) => fr)).size, 4);
  assert.match(songs[0].fr, /8 en Charisme/);
  assert.match(songs[0].en, /8 in Charisma/);
  // Two abilities as low as each other take turns.
  assert.equal(new Set(Array.from({ length: 8 }, (_, turn) => insultFor({ ...sheet, intelligence: '8' }, turn).fr)).size, 8);
  // Nothing written, or nothing to laugh at: there is always something to say.
  for (const scores of [{}, { force: '18', charisme: '15' }]) {
    const { fr, en } = insultFor(scores, 1);
    assert.ok(fr.length > 20 && en.length > 20);
    assert.doesNotMatch(fr + en, /\{|Infinity|NaN/);
  }
});

test('hardly any visit tells of the ritual, and none once it has served', () => {
  const visits = Array.from({ length: 300 }, (_, visit) => visit + 1);
  const heard = (['tavern', 'door'] as const).map((place) => visits.filter((visit) => tellsRitual(place, visit, false)).length);
  assert.deepEqual(heard, [12, 25]);
  assert.equal(visits.some((visit) => tellsRitual('tavern', visit, true) || tellsRitual('door', visit, true)), false);
  // Each of them has what it takes, and neither gives the word away.
  for (const { fr, en } of Object.values(RITUAL)) {
    assert.match(fr, /inspiré/);
    assert.match(en, /inspired/);
    assert.doesNotMatch(fr + en, /nox|éclipse|eclipse/i);
  }
});

test('no rumour is told twice', () => {
  assert.equal(new Set(RUMOURS.map(({ fr }) => fr)).size, RUMOURS.length);
  assert.equal(new Set(RUMOURS.map(({ en }) => en)).size, RUMOURS.length);
});
