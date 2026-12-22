import assert from 'node:assert/strict';
import test from 'node:test';
import { readPaletteQuery } from './paletteQuery';

const amount = (sign: 1 | -1, value: number, name: string) => ({
  type: 'amount', sign, amount: value, name,
});

test('reads dice, with advantage when asked', () => {
  assert.deepEqual(readPaletteQuery(' 2d6+3 '), { type: 'dice', expression: '2d6+3', mode: 'normal' });
  assert.deepEqual(readPaletteQuery('d20+5 av'), { type: 'dice', expression: 'd20+5', mode: 'avantage' });
  assert.deepEqual(readPaletteQuery('d20 dis'), { type: 'dice', expression: 'd20', mode: 'desavantage' });
  assert.deepEqual(readPaletteQuery('d20+{{dex}} av', { dexterite: '16' }), { type: 'dice', expression: 'd20+3', mode: 'avantage' });
  assert.deepEqual(readPaletteQuery('d20+{{xyz}}'), { type: 'invalid-dice', reason: 'reference' });
  assert.deepEqual(readPaletteQuery('40d6'), { type: 'invalid-dice', reason: 'limit' });
  assert.deepEqual(readPaletteQuery('0d6'), { type: 'invalid-dice', reason: 'invalid' });
});

test('reads signed numbers as a change', () => {
  assert.deepEqual(readPaletteQuery('-12'), amount(-1, 12, ''));
  assert.deepEqual(readPaletteQuery('−12 PV'), amount(-1, 12, 'PV'));
  assert.deepEqual(readPaletteQuery('+10po'), amount(1, 10, 'po'));
  assert.deepEqual(readPaletteQuery('-1 potion de soin'), amount(-1, 1, 'potion de soin'));
  assert.deepEqual(readPaletteQuery('-potion'), amount(-1, 1, 'potion'));
});

test('reads verbs in both languages', () => {
  assert.deepEqual(readPaletteQuery('dégâts 12'), amount(-1, 12, 'pv'));
  assert.deepEqual(readPaletteQuery('12 damage'), amount(-1, 12, 'pv'));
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
    type: 'text', text: 'dégâts épée', mode: 'normal', commandsOnly: false,
  });
  assert.deepEqual(readPaletteQuery('athlétisme av'), {
    type: 'text', text: 'athlétisme', mode: 'avantage', commandsOnly: false,
  });
  // Alone, the word is a search like another.
  assert.equal(readPaletteQuery('avantage').type, 'text');
  assert.deepEqual(readPaletteQuery('> repos'), {
    type: 'text', text: 'repos', mode: 'normal', commandsOnly: true,
  });
});
