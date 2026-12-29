import assert from 'node:assert/strict';
import { test } from 'node:test';
import { epitaphOf, EPITAPHS } from './epitaph';

test('the flaw of the character is their epitaph: its first sentence, without its layout', () => {
  assert.equal(epitaphOf('Je parie toujours une fois de trop.', 'Isolde').fr, '« Je parie toujours une fois de trop. »');
  assert.equal(epitaphOf('**Têtue** comme une mule. Et rancunière.', 'Isolde').fr, '« Têtue comme une mule. »');
  assert.equal(epitaphOf('- Trop curieuse\n- Trop bavarde', 'Isolde').fr, '« Trop curieuse »');
});

test('without a flaw, or with a whole page of it, a name always gets the same words', () => {
  const [one, again] = [epitaphOf('', 'Kaela'), epitaphOf('  \n ', 'Kaela')];
  assert.ok(EPITAPHS.includes(one));
  assert.equal(one, again);
  assert.ok(EPITAPHS.includes(epitaphOf('mot '.repeat(80), 'Kaela')));
  assert.ok(EPITAPHS.includes(epitaphOf('', '')));
});
