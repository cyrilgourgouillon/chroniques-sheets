import assert from 'node:assert/strict';
import { test } from 'node:test';
import { version } from '../package.json';
import manifest from '../public/manifest.json';
import { readChoice } from './choice';
import { insertionFor, shown, type Place } from './note';

/** The note once the images are in it. */
const written = (text: string, cursor: Place | null) => {
  const { at, text: added } = insertionFor(text, cursor, '![[a.png]]');
  const lines = text.split('\n');
  lines[at.line] = lines[at.line].slice(0, at.ch) + added + lines[at.line].slice(at.ch);
  return lines.join('\n');
};

test('the installable plugin carries its own version', () => {
  assert.equal(manifest.id, 'chroniques-portraits');
  assert.equal(manifest.version, version);
});

test('the images go to the cursor', () => {
  assert.equal(written('', { line: 0, ch: 0 }), '![[a.png]]');
  assert.equal(written('Un garde : \nIl dort.', { line: 0, ch: 11 }), 'Un garde : ![[a.png]]\nIl dort.');
  assert.equal(written('---\nlieu: port\n---\nUn garde', { line: 3, ch: 8 }), '---\nlieu: port\n---\nUn garde![[a.png]]');
});

test('the properties of a note are never broken', () => {
  const note = '---\nlieu: port\n---\nUn garde';
  for (const cursor of [{ line: 0, ch: 0 }, { line: 1, ch: 4 }, { line: 2, ch: 3 }]) assert.equal(written(note, cursor), '---\nlieu: port\n---\n![[a.png]]\nUn garde');
  assert.equal(written('---\r\nlieu: port\r\n---', { line: 0, ch: 0 }), '---\r\nlieu: port\r\n---\n![[a.png]]');
  // A line drawn across the page is not the beginning of properties.
  assert.equal(written('Un garde\n---\nUn autre', { line: 0, ch: 0 }), '![[a.png]]Un garde\n---\nUn autre');
  assert.equal(written('---\nUn garde', { line: 0, ch: 0 }), '![[a.png]]---\nUn garde');
});

test('a note that is being read gets them at its end', () => {
  assert.equal(written('Un garde', null), 'Un garde\n![[a.png]]');
  assert.equal(written('', null), '![[a.png]]');
});

test('an image shows whichever way the vault writes its links', () => {
  assert.deepEqual(['[[a.png]]', '![[a.png]]', '[a](a.png)'].map(shown), ['![[a.png]]', '![[a.png]]', '![a](a.png)']);
});

test('whatever was stored, a choice comes out of it', () => {
  const first = {
    folder: '', images: 'both', ring: 'metal', hasProperties: false,
  };
  for (const stored of [null, 'x', {}, {
    folder: 7, images: 'toString', ring: 'gold', hasProperties: 'yes',
  }]) assert.deepEqual(readChoice(stored), first);
  const chosen = {
    folder: 'PNJ/Images', images: 'token', ring: 'foe', hasProperties: true,
  };
  assert.deepEqual(readChoice(chosen), chosen);
});
