import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appearanceOf } from '../appearance';
import { inState, STATES } from '../state';
import {
  drawToken, RINGS, TOKEN_SIZE, type TokenOptions,
} from './token';

const token = (options?: TokenOptions, fields = {}) => drawToken(appearanceOf(fields), options);
const distinct = (pictures: ReturnType<typeof token>[]) => new Set(pictures.map(({ pixels }) => String(pixels))).size;

test('a token is round, with nothing in its corners', () => {
  for (const ring of RINGS) {
    const { width, height, ...picture } = token({ ring });
    assert.deepEqual([width, height], [TOKEN_SIZE, TOKEN_SIZE]);
    assert.ok([0, TOKEN_SIZE - 1, TOKEN_SIZE * (TOKEN_SIZE - 1), TOKEN_SIZE ** 2 - 1].every((corner) => picture.pixels[corner] === null), ring);
    assert.ok(picture.pixels.filter(Boolean).length > 780, ring);
  }
  assert.equal(distinct(RINGS.map((ring) => token({ ring }))), RINGS.length);
});

test('a hat passes in front of the ring', () => {
  const top = (fields: object) => token({ ring: 'foe' }, fields).pixels.slice(TOKEN_SIZE, TOKEN_SIZE * 3);
  assert.notDeepEqual(top({ avatar_hat_style: 'wizard' }), top({}));
});

test('numbers tell a guard from the next one, up to two digits', () => {
  assert.equal(distinct([0, 1, 2, 8, 10, 12, 99].map((number) => token({ number }))), 7);
  assert.deepEqual(token({ number: 250 }).pixels, token({ number: 99 }).pixels);
  assert.deepEqual(token({ number: -3 }).pixels, token().pixels);
});

test('each state shows on the token', () => {
  assert.equal(distinct(STATES.map(({ value }) => drawToken(inState(appearanceOf({}), value)))), STATES.length);
});
