import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Roll } from '@chroniques/dice-core';
import { RollCard, type DicePicker } from './RollCard';

// The card reads its colours from the page, and there is none here.
Object.assign(globalThis, { document: { body: {} }, getComputedStyle: () => ({ getPropertyValue: () => '' }) });

const roll = (values: readonly number[], sides: number, modifier = 0): Roll => ({
  request: { name: '', formula: `${values.length}d${sides}`, mode: 'normal' } as Roll['request'],
  critical: null,
  modifier,
  total: values.reduce((sum, value) => sum + value, modifier),
  dice: values.map((value) => ({ sides, value, dropped: false })),
});
/** How many small dice the card lists under its total. */
const listed = (rolled: Roll, pick?: DicePicker) => renderToStaticMarkup(<RollCard roll={rolled} set="gems" pick={pick} />).match(/class="fallen-die"/g)?.length ?? 0;

test('a result says each thing once', () => {
  assert.equal(listed(roll([17], 20)), 0, 'the die is on the table already');
  assert.equal(listed(roll([17], 20, 3)), 1, 'with a bonus, the die explains the total');
  assert.equal(listed(roll([3, 5], 6)), 2);
  assert.equal(listed(roll(Array(12).fill(4), 6)), 0, 'too many to be read');
});

test('without dice on the table, those of the card can all be thrown again', () => {
  const pick: DicePicker = { label: (sides, value) => `d${sides} ${value}`, onReroll: () => {} };
  assert.equal(listed(roll([17], 20), pick), 1);
  assert.equal(listed(roll(Array(12).fill(4), 6), pick), 12);
  assert.equal(listed(roll([17], 20), { ...pick, isDouble: true }), 0);
});
