import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crc32 } from 'node:zlib';
import { fileNameOf } from '@chroniques/common';
import { namesFor } from './images';
import type { Somebody } from './people';
import { zipped } from './zip';

const bytes = (text: string) => new TextEncoder().encode(text);

test('a zip holds each file as it is, under its name', () => {
  const files = [{ path: 'garde-1-jeton.png', bytes: bytes('un garde') }, { path: 'érudite.png', bytes: bytes('') }];
  const zip = zipped(files);
  const view = new DataView(zip.buffer);
  const end = zip.length - 22;
  assert.equal(view.getUint32(end, true), 0x06054b50);
  assert.equal(view.getUint16(end + 10, true), 2);
  let entry = view.getUint32(end + 16, true);
  assert.equal(entry + view.getUint32(end + 12, true), end);
  for (const file of files) {
    assert.equal(view.getUint32(entry, true), 0x02014b50);
    const [sum, size, length, at] = [view.getUint32(entry + 16, true), view.getUint32(entry + 24, true), view.getUint16(entry + 28, true), view.getUint32(entry + 42, true)];
    assert.equal(new TextDecoder().decode(zip.slice(entry + 46, entry + 46 + length)), file.path);
    assert.equal(view.getUint32(at, true), 0x04034b50);
    const content = zip.slice(at + 30 + length, at + 30 + length + size);
    assert.deepEqual(content, file.bytes);
    assert.equal(sum, crc32(file.bytes));
    entry += 46 + length;
  }
});

test('two people never share the name of a file', () => {
  const guard = (number: number) => ({ fields: { classe: 'Garde' }, token: { number } }) as unknown as Somebody;
  assert.deepEqual(namesFor([guard(1), guard(2), guard(0), guard(0)], 'token', 'jeton'), ['garde-1-jeton.png', 'garde-2-jeton.png', 'garde-jeton.png', 'garde-jeton-2.png']);
  assert.deepEqual(namesFor([guard(1)], 'portrait', 'jeton'), ['garde-1.png']);
  assert.deepEqual(['Élodie d’Aubépine', '  ', '../..', 'Vol\\:*?'].map((name) => fileNameOf(name, 'portrait')), ['elodie-d-aubepine', 'portrait', 'portrait', 'vol']);
});
