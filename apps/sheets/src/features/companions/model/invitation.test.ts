import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { introduced } from '@/shared/sheet/companions';
import { parseSheet, serializeCollectionFile } from '@/shared/sheet/model';
import { portraitCode, readInvitation } from './invitation';

const file = readFileSync('docs/exemple-personnage.json', 'utf8');
const isolde = parseSheet(file);
const kresk = { nom_personnage: 'Kresk', classe: 'Barbare' };

test('a portrait goes from one player to another, short and without anything private', () => {
  const code = portraitCode(isolde);
  assert.equal(code.includes('\n'), false);
  assert.ok(code.length < 700, `${code.length} characters`);
  assert.deepEqual(Object.keys(JSON.parse(code)).sort(), ['character', 'life', 'other']);
  assert.ok(Object.keys(JSON.parse(code).other).every((field) => field.startsWith('avatar_')));
  assert.equal(JSON.parse(code).character.appearance.avatar.glasses, 'clear');
  assert.deepEqual(readInvitation(code, kresk).guest, introduced(isolde));
});

test('it is read as a chat sends it back, and so is a whole sheet', () => {
  const code = portraitCode(isolde);
  for (const text of [`\`\`\`json\n${code}\n\`\`\``, `Voilà la mienne : ${code} à demain !`, file]) {
    assert.deepEqual(readInvitation(text, kresk).guest, introduced(isolde), text.slice(0, 30));
  }
});

test('what is not somebody else is refused, each for its own reason', () => {
  const collection = serializeCollectionFile({
    schemaVersion: 1, activeCharacterId: null, characters: {}, generation: '',
  } as unknown as Parameters<typeof serializeCollectionFile>[0]);
  for (const text of ['', 'Brok', '{', '[]', '{"a":1}', collection]) assert.equal(readInvitation(text, kresk).refusal, 'unreadable', text.slice(0, 20));
  assert.equal(readInvitation('{"character":{"identity":{"class":"Barde"}}}', kresk).refusal, 'nameless');
  assert.equal(readInvitation(portraitCode(isolde), isolde).refusal, 'yourself');
});
