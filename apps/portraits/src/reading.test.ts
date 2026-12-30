import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { portraitFile } from '@chroniques/portrait';
import { drawGuest } from '@chroniques/portrait/crowd';
import { readGuest } from './reading';

test('a portrait comes back from Sheets as it left, whatever a chat puts around it', () => {
  const { trade, fields } = drawGuest({ trade: 'smith', language: 'fr' });
  const named = { ...fields, nom_personnage: 'Maude' };
  const code = JSON.stringify(portraitFile(named));
  for (const text of [code, `Voilà : ${code} à demain`, `\`\`\`json\n${code}\n\`\`\``]) assert.deepEqual(readGuest(text, 'fr'), { trade, fields: named });
});

test('a whole sheet gives its portrait, and nothing of its secrets', () => {
  const guest = readGuest(readFileSync('docs/exemple-personnage.json', 'utf8'), 'fr');
  assert.equal(guest?.fields.nom_personnage, 'Isolde Brumefer');
  assert.equal(guest?.fields.avatar_second_item, 'mug');
  assert.ok(Object.keys(guest?.fields ?? {}).every((field) => /^(nom_personnage|classe|espece|niveau|avatar_\w+)$/.test(field)));
});

test('anything else is refused', () => {
  for (const text of ['', 'Salut !', '{', '[]', '{"a":1}', '{"people":[]}']) assert.equal(readGuest(text, 'fr'), null, text);
});
