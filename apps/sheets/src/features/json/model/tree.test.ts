import assert from 'node:assert/strict';
import test from 'node:test';
import {
  branchesOf, flipped, isBox, matchesIn, pathKey, readAs, summaryOf, withValue, type JsonValue,
} from './tree';

const SHEET = {
  character: { identity: { characterName: 'Kaela', class: 'Guerrière' } },
  weapons: [{ name: 'Épée longue', damage: '1d8' }, { name: 'Dague', damage: '1d4' }],
  life: { level: 5, inspiration: true, note: null },
  languages: ['Commun', 'Nain'],
} satisfies JsonValue;

test('changes one value and leaves the rest as it is', () => {
  const next = withValue(SHEET, ['weapons', '1', 'damage'], '1d6') as typeof SHEET;
  assert.deepEqual(next.weapons, [SHEET.weapons[0], { name: 'Dague', damage: '1d6' }]);
  assert.equal(next.character, SHEET.character);
  assert.equal(SHEET.weapons[1].damage, '1d4');
});

test('keeps the kind of the value that is replaced', () => {
  assert.deepEqual([readAs('5', '6'), readAs(5, '6'), readAs(5, 'six'), readAs(5, ' '), readAs(null, ''), readAs(null, 'a')], ['6', 6, undefined, undefined, null, 'a']);
});

test('a box is ticked the way it is written', () => {
  assert.deepEqual([true, 'true', 'false'].map(flipped), [false, 'false', 'true']);
  assert.deepEqual([true, 'false', 'vrai', null, 1].map(isBox), [true, true, false, false, false]);
});

test('sums a closed branch up by its name, its values, or its fields', () => {
  assert.equal(summaryOf(SHEET.weapons), 'Épée longue, Dague');
  assert.equal(summaryOf(SHEET.languages), 'Commun, Nain');
  assert.equal(summaryOf(SHEET.life), 'level, inspiration, note');
  assert.equal(summaryOf(SHEET.character.identity), 'Kaela');
});

test('finds keys and values, accents or not, and opens the way to them', () => {
  const { shown, opened, count } = matchesIn(SHEET, 'epee');
  assert.equal(count, 1);
  assert.deepEqual([...opened].sort(), [[], ['weapons'], ['weapons', '0']].map(pathKey).sort());
  assert.ok(shown.has(pathKey(['weapons', '0', 'name'])) && !shown.has(pathKey(['weapons', '1'])));
  // What a branch holds comes with it, closed.
  const branch = matchesIn(SHEET, 'identity');
  assert.ok(branch.shown.has(pathKey(['character', 'identity', 'class'])) && !branch.opened.has(pathKey(['character', 'identity'])));
  assert.equal(matchesIn(SHEET, 'dragon').count, 0);
});

test('lists every branch', () => {
  assert.equal(branchesOf(SHEET).length, 8);
});
