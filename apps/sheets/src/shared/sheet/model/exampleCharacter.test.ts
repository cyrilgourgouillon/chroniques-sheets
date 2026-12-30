import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readRollExpressions, readyRollExpressions } from '@/features/dice/model';
import { ADDED_FIELDS } from '@chroniques/portrait';
import { parseSheet, serializeSheet } from './sheetSerializer';

const file = readFileSync('docs/exemple-personnage.json', 'utf8');
const englishFile = readFileSync('docs/exemple-personnage.en.json', 'utf8');

/** Every path of a document, without the values. */
const paths = (value: unknown, prefix = ''): string[] => {
  if (Array.isArray(value)) return value.flatMap((item) => paths(item, `${prefix}[]`));
  if (value === null || typeof value !== 'object') return [prefix];
  return Object.entries(value).flatMap(([key, item]) => paths(item, `${prefix}.${key}`));
};

test('the example character of the docs is fully understood', () => {
  const sheet = parseSheet(file, { validateFields: true });
  assert.equal(sheet.nom_personnage, 'Isolde Brumefer');
  // Whatever is written in the file comes back in an export: no key is misspelt or dropped.
  const exported = new Set(paths(JSON.parse(serializeSheet(sheet))));
  assert.deepEqual([...new Set(paths(JSON.parse(file)))].filter((path) => !exported.has(path)), []);
  // The fields of the portrait that came later are there, and nothing else is.
  assert.deepEqual(Object.keys(JSON.parse(serializeSheet(sheet)).other ?? {}).sort(), [...ADDED_FIELDS].sort());
});

test('every roll of the example character can be thrown', () => {
  const sheet = parseSheet(file, { validateFields: true });
  const fields = Object.keys(sheet).filter((field) => field.includes('jets'));
  const typed = fields.flatMap((field) => readRollExpressions(sheet, field));
  assert.ok(typed.length > 15);
  assert.ok(typed.some(({ expression }) => expression.includes('{{cha}}')));
  assert.deepEqual(fields.flatMap((field) => readyRollExpressions(sheet, field)).map(({ name }) => name), typed.map(({ name }) => name));
});

/** The document with every sentence taken out: what is left is the same in any language. */
const withoutWords = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(withoutWords);
  if (value === null || typeof value !== 'object') return typeof value === 'string' && /\s|^\p{Lu}|[^\x20-\x7e]/u.test(value) && !/^\d*d\d/.test(value) ? '…' : value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withoutWords(item)]));
};
const WORDS_OF_ONE_LANGUAGE = ['perforant', 'contondant', 'piercing', 'bludgeoning'];

test('the English example is the same character, down to the last point', () => {
  const told = (text: string) => JSON.parse(WORDS_OF_ONE_LANGUAGE.reduce((all, word) => all.replaceAll(`"${word}"`, '"…"'), JSON.stringify(withoutWords(JSON.parse(text)))));
  assert.deepEqual(told(englishFile), told(file));
  const sheet = parseSheet(englishFile, { validateFields: true });
  assert.equal(sheet.classe, 'Bard');
  assert.deepEqual(Object.keys(sheet).sort(), Object.keys(parseSheet(file, { validateFields: true })).sort());
});
