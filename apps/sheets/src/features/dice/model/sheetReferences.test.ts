import assert from 'node:assert/strict';
import test from 'node:test';
import { readDiceExpression } from '@chroniques/dice-core';
import { withSheetValues } from './sheetReferences';
import { FAVORITE_ROLLS_FIELD, readFavoriteRolls } from './favoriteRolls';
import { readRollExpressions, readyRollExpressions } from './rollExpressions';

const SHEET = {
  force: '8', dexterite: '16', constitution: '11', intelligence: '', sagesse: '12', charisme: '20',
};
const worth = (expression: string, data: Record<string, unknown> = SHEET) => withSheetValues(expression, data);
const errorOf = (expression: string) => {
  const result = readDiceExpression(worth(expression));
  return 'error' in result ? result.error : null;
};

test('an ability is worth its modifier, whatever way it is named', () => {
  for (const name of ['dex', 'dext', 'DEX', 'dextérité', 'Dexterite', 'dexterity', ' dex ']) {
    assert.equal(worth(`1d8+{{${name}}}`), '1d8+3', name);
  }
  assert.equal(worth('1d8+{{sag}}'), '1d8+1');
  assert.equal(worth('1d8+{{wis}}'), '1d8+1');
  assert.equal(worth('1d8+{{str}}'), worth('1d8+{{for}}'));
  assert.equal(worth('1d8+{{dex}}', { dexterite: '20' }), '1d8+5');
});

test('the proficiency bonus and the level have names too', () => {
  const data = { ...SHEET, niveau: '9' };
  for (const name of ['maitrise', 'maîtrise', 'mai', 'BM', 'proficiency', 'prof', 'pb']) assert.equal(worth(`1d20+{{${name}}}`, data), '1d20+4', name);
  for (const name of ['niveau', 'niv', 'level', 'LVL']) assert.equal(worth(`1d10+{{${name}}}`, data), '1d10+9', name);
  assert.equal(worth('1d20+{{cha}}+{{maitrise}}', data), '1d20+5+4');
  // The number typed on the sheet wins over the computed one, as everywhere else.
  assert.equal(worth('1d20+{{maitrise}}', { ...data, bonus_maitrise: '6' }), '1d20+6');
});

test('the sign follows the modifier, and a modifier of 0 leaves no trace', () => {
  assert.equal(worth('1d8+{{for}}'), '1d8-1');
  assert.equal(worth('1d8-{{for}}'), '1d8+1');
  assert.equal(worth('1d8-{{dex}}'), '1d8-3');
  assert.equal(worth('1d8 + {{dex}} + 2'), '1d8 + 3 + 2');
  assert.equal(worth('1d8+{{con}}+2'), '1d8+2');
  // A blank score is an average one.
  assert.equal(worth('1d8 + {{int}}'), '1d8');
});

test('an ability can come first, and several can add up', () => {
  assert.deepEqual(readDiceExpression(worth('{{cha}}+1d8+{{dex}}')), { expression: { groups: [{ count: 1, sides: 8 }], modifier: 8 } });
  for (const [expression, modifier] of [['{{for}}+1d8', -1], ['{{con}}+1d8', 0]] as const) {
    assert.deepEqual(readDiceExpression(worth(expression)), { expression: { groups: [{ count: 1, sides: 8 }], modifier } });
  }
});

test('an unknown or misplaced ability is refused, and said to be one', () => {
  for (const expression of ['1d8+{{xyz}}', '1d8+{{de}}', '1d8+{{ }}', '1d8+2{{dex}}', '{{dex}}d6', '1d{{dex}}', '1d8 {{dex}}', '{{vit}}+1d8']) {
    assert.equal(errorOf(expression), 'reference', expression);
  }
  assert.equal(errorOf('1d8+{{dex'), 'invalid');
  assert.equal(errorOf('1d8+{dex}'), 'invalid');
  // Without a die there is nothing to throw.
  assert.equal(errorOf('{{dex}}'), 'other');
});

test('the sheet keeps what was typed, and the rolls follow its scores', () => {
  const data = { ...SHEET, sort1_jets: ['1d4+{{cha}}', { expression: '1d6+{{oups}}', name: 'Non' }, ''], [FAVORITE_ROLLS_FIELD]: [{ name: 'Fuite', expression: 'd20+{{dex}}' }, { name: 'Non', expression: 'd20+{{oups}}' }] };
  assert.equal(readRollExpressions(data, 'sort1_jets')[0].expression, '1d4+{{cha}}');
  assert.deepEqual(readyRollExpressions(data, 'sort1_jets'), [{ expression: '1d4+5', name: '' }]);
  assert.deepEqual(readyRollExpressions({ ...data, charisme: '14' }, 'sort1_jets'), [{ expression: '1d4+2', name: '' }]);
  assert.deepEqual(readFavoriteRolls(data), [{ name: 'Fuite', expression: 'd20+{{dex}}' }]);
});
