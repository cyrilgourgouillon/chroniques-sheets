import assert from 'node:assert/strict';
import test from 'node:test';
import { JSON_AUTOSAVE_DELAY_MS, parseJsonDraft, scheduleJsonAutosave } from './jsonAutosave';

test('uses a one-second autosave delay', () => {
  assert.equal(JSON_AUTOSAVE_DELAY_MS, 1000);
});

test('parses valid JSON drafts and reports malformed JSON', () => {
  assert.equal(parseJsonDraft('{"nom_personnage":"Kaela"}').value?.nom_personnage, 'Kaela');
  assert.match(parseJsonDraft('{invalid').error, /JSON|position|property/i);
});

test('saves a valid draft after the debounce delay', async () => {
  const saved: Record<string, unknown>[] = [];
  scheduleJsonAutosave('{"nom_personnage":"Kaela"}', (data) => { saved.push(data); }, 10);
  assert.equal(saved.length, 0);
  await new Promise((resolve) => { setTimeout(resolve, 25); });
  assert.equal(saved[0]?.nom_personnage, 'Kaela');
});

test('does not save invalid drafts and cancels superseded drafts', async () => {
  let saved: string | undefined;
  scheduleJsonAutosave('{invalid', () => { saved = 'invalid'; }, 10);
  const cancel = scheduleJsonAutosave('{"nom_personnage":"Ancien"}', () => { saved = 'ancien'; }, 10);
  cancel();
  await new Promise((resolve) => { setTimeout(resolve, 25); });
  assert.equal(saved, undefined);
});
