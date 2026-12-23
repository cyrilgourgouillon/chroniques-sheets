import assert from 'node:assert/strict';
import test from 'node:test';
import { readPaletteQuery } from './paletteQuery';

const amount = (sign: 1 | -1, value: number, name: string) => ({
  type: 'amount', sign, amount: value, name,
});

test('reads dice, with advantage when asked', () => {
  assert.deepEqual(readPaletteQuery(' 2d6+3 '), { type: 'dice', expression: '2d6+3', options: { mode: 'normal' } });
  assert.deepEqual(readPaletteQuery('d20+5 av'), { type: 'dice', expression: 'd20+5', options: { mode: 'avantage' } });
  assert.deepEqual(readPaletteQuery('d20 dis'), { type: 'dice', expression: 'd20', options: { mode: 'desavantage' } });
  assert.deepEqual(readPaletteQuery('d20+{{dex}} av', { dexterite: '16' }), { type: 'dice', expression: 'd20+3', options: { mode: 'avantage' } });
  assert.deepEqual(readPaletteQuery('d20+{{xyz}}'), { type: 'invalid-dice', reason: 'reference' });
  assert.deepEqual(readPaletteQuery('41d6'), { type: 'invalid-dice', reason: 'limit' });
  assert.deepEqual(readPaletteQuery('0d6'), { type: 'invalid-dice', reason: 'invalid' });
});

test('reads signed numbers as a change', () => {
  assert.deepEqual(readPaletteQuery('-12'), amount(-1, 12, ''));
  assert.deepEqual(readPaletteQuery('−12 PV'), amount(-1, 12, 'PV'));
  assert.deepEqual(readPaletteQuery('+10po'), amount(1, 10, 'po'));
  assert.deepEqual(readPaletteQuery('-1 potion de soin'), amount(-1, 1, 'potion de soin'));
  assert.deepEqual(readPaletteQuery('-potion'), amount(-1, 1, 'potion'));
});

test('reads coins to compare', () => {
  assert.deepEqual(readPaletteQuery('20 po en pp'), {
    type: 'exchange', amount: 20, from: 'po', to: 'pp',
  });
  assert.deepEqual(readPaletteQuery('3pp = pa'), {
    type: 'exchange', amount: 3, from: 'pp', to: 'pa',
  });
  assert.deepEqual(readPaletteQuery('15 silver'), {
    type: 'exchange', amount: 15, from: 'pa', to: null,
  });
  assert.equal(readPaletteQuery('3 potions').type, 'text');
  assert.equal(readPaletteQuery('20 po en or massif').type, 'text');
});

test('reads verbs in both languages', () => {
  assert.deepEqual(readPaletteQuery('dégâts 12'), amount(-1, 12, 'pv'));
  assert.deepEqual(readPaletteQuery('12 damage'), amount(-1, 12, 'pv'));
  assert.deepEqual(readPaletteQuery('12 dégâts'), amount(-1, 12, 'pv'));
  assert.deepEqual(readPaletteQuery('dégâts 12 feu'), amount(-1, 12, 'feu'));
  assert.deepEqual(readPaletteQuery('soin 8'), amount(1, 8, 'pv'));
  assert.deepEqual(readPaletteQuery('temp 5'), amount(1, 5, 'temp'));
  assert.deepEqual(readPaletteQuery('retirer 2 torches'), amount(-1, 2, 'torches'));
  assert.deepEqual(readPaletteQuery('ajouter sort Hâte'), { type: 'add', name: 'sort Hâte' });
  assert.deepEqual(readPaletteQuery('+ potion 3'), { type: 'add', name: 'potion 3' });
  assert.deepEqual(readPaletteQuery('+'), { type: 'add', name: '' });
});

test('leaves the rest to the search', () => {
  assert.deepEqual(readPaletteQuery('  '), { type: 'empty' });
  assert.deepEqual(readPaletteQuery('dégâts épée'), {
    type: 'text', text: 'dégâts épée', options: { mode: 'normal' }, commandsOnly: false,
  });
  assert.deepEqual(readPaletteQuery('athlétisme av'), {
    type: 'text', text: 'athlétisme', options: { mode: 'avantage' }, commandsOnly: false,
  });
  // Alone, the word is a search like another.
  assert.equal(readPaletteQuery('avantage').type, 'text');
  assert.deepEqual(readPaletteQuery('> repos'), {
    type: 'text', text: 'repos', options: { mode: 'normal' }, commandsOnly: true,
  });
});

test('reads what a roll has to reach, and how many times it is made, in any order', () => {
  const options = (input: string) => {
    const query = readPaletteQuery(input);
    return 'options' in query ? query.options : null;
  };
  assert.deepEqual(options('athlétisme dd 15'), { mode: 'normal', target: { kind: 'difficulty', value: 15 } });
  assert.deepEqual(options('rapière x3 ca 14 av'), { mode: 'avantage', target: { kind: 'armor', value: 14 }, repeat: 3 });
  assert.deepEqual(options('rapière av ca14 ×3'), options('3x rapière av ca 14'));
  assert.deepEqual(readPaletteQuery('1d20+5 dc 12'), { type: 'dice', expression: '1d20+5', options: { mode: 'normal', target: { kind: 'difficulty', value: 12 } } });
  // Without anything to roll, these are words like the others.
  assert.deepEqual([options('dd 15'), options('ca 14')], [{ mode: 'normal' }, { mode: 'normal' }]);
});

test('reads where the hit points stand', () => {
  for (const input of ['pv 35', 'PV = 35', '35 pv', '=35', 'hp 35', 'points de vie 35']) assert.deepEqual(readPaletteQuery(input), { type: 'hit-points', points: 35 }, input);
  assert.equal(readPaletteQuery('+35 pv').type, 'amount');
});
