import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawGroup } from '@chroniques/portrait/crowd';
import { settle } from './people';
import {
  hang, LONGEST_MEMORY, readDraws, readSettings, updateIn,
} from './storage';

const group = () => drawGroup({ language: 'fr' }).map(settle);
const EMPTY = readDraws(null);

test('the groups are found again, and a damaged store is an empty one', () => {
  assert.deepEqual(EMPTY, {
    groups: [], at: 0, trade: null, race: null,
  });
  const draws = {
    ...hang(hang(EMPTY, group()), group()), at: 0, trade: 'smith', race: 'dwarf',
  };
  assert.deepEqual(readDraws(JSON.parse(JSON.stringify(draws))), draws);
  assert.deepEqual(readDraws({
    ...draws, at: 12, trade: 'pirate', race: 'toString', groups: [...draws.groups, 'x', []],
  }), {
    ...draws, at: 1, trade: null, race: null,
  });
});

test('a new group takes the place of what was undone, and the oldest are forgotten', () => {
  const [first, second, third] = [group(), group(), group()];
  const draws = { ...hang(hang(EMPTY, first), second), at: 0 };
  assert.deepEqual(hang(draws, third).groups, [first, third]);
  const many = Array.from({ length: LONGEST_MEMORY + 3 }, group).reduce(hang, EMPTY);
  assert.deepEqual([many.groups.length, many.at], [LONGEST_MEMORY, LONGEST_MEMORY - 1]);
});

test('whoever is in several groups changes in all of them', () => {
  const [one, ...others] = group();
  const draws = updateIn(hang(hang(EMPTY, [one, ...others]), [one]), { ...one, folder: 'Le port' });
  assert.deepEqual(draws.groups.map(([first]) => first.folder), ['Le port', 'Le port']);
  assert.equal(draws.groups[0][1], others[0]);
});

test('the settings are read one by one', () => {
  assert.deepEqual(readSettings(null), { theme: 'fighter', language: 'fr' });
  assert.deepEqual(readSettings({ theme: 'eclipse', language: 'en' }), { theme: 'fighter', language: 'en' });
  assert.equal(readSettings({ theme: 'bard' }).theme, 'bard');
});
