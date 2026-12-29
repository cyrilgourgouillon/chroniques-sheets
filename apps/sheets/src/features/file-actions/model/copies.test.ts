import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CharacterEntry } from '@/shared/sheet/model';
import {
  charactersToCopy, COPY_LASTS, normalizeCopies, type Copies,
} from './copies';

const NOW = Date.parse('2026-12-22T12:00:00.000Z');
const DAY = 86_400_000;
const daysAgo = (days: number) => NOW - days * DAY;
const entry = (id: string, createdDaysAgo: number, updatedDaysAgo: number): CharacterEntry => ({
  id, createdAt: new Date(daysAgo(createdDaysAgo)).toISOString(), updatedAt: new Date(daysAgo(updatedDaysAgo)).toISOString(), data: {},
});
const NEVER: Copies = { characters: {}, askAfter: 0 };
const atRisk = (character: CharacterEntry, copies = NEVER) => charactersToCopy([character], copies, NOW).length;

test('a character older than a month and never copied is worth a reminder, a new one is not', () => {
  assert.equal(COPY_LASTS, 30 * DAY);
  assert.equal(atRisk(entry('one', 40, 1)), 1);
  assert.equal(atRisk(entry('one', 10, 1)), 0);
});

test('only what has changed since an old copy counts', () => {
  const copied = (days: number): Copies => ({ characters: { one: daysAgo(days) }, askAfter: 0 });
  assert.equal(atRisk(entry('one', 90, 1), copied(45)), 1);
  assert.equal(atRisk(entry('one', 90, 1), copied(5)), 0);
  assert.equal(atRisk(entry('one', 90, 60), copied(45)), 0);
});

test('« later » is respected, and what the browser holds never breaks the page', () => {
  assert.equal(atRisk(entry('one', 40, 1), { characters: {}, askAfter: NOW + DAY }), 0);
  assert.deepEqual(normalizeCopies(null), NEVER);
  assert.deepEqual(normalizeCopies({ characters: { one: 12, two: 'hier' }, askAfter: 'jamais' }), { characters: { one: 12 }, askAfter: 0 });
});
