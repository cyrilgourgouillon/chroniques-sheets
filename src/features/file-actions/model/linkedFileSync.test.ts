import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import { serializeSheet } from '@/shared/sheet/model';
import {
  decideLinkedFileSync, fileDiffersFromBaseline, hasLocalChanges, isSyncConflict,
} from './linkedFileSync';

const baselineSheet = { nom_personnage: 'Kaela', niveau: '5' };
const baseline = serializeSheet(baselineSheet);
const localEdited = { ...baselineSheet, niveau: '6' };
const externalEdited = serializeSheet({ ...baselineSheet, niveau: '7' });

describe('linkedFileSync', () => {
  test('ignores formatting-only rewrites of the same file', () => {
    const reformatted = JSON.stringify(JSON.parse(baseline), null, 4);
    assert.equal(fileDiffersFromBaseline(reformatted, baseline), false);
    assert.equal(isSyncConflict(localEdited, reformatted, baseline), false);
  });

  test('detects browser edits against the last known file', () => {
    assert.equal(hasLocalChanges(baselineSheet, baseline), false);
    assert.equal(hasLocalChanges(localEdited, baseline), true);
    assert.equal(hasLocalChanges(localEdited, null), false);
  });

  test('loads an external change when there are no pending local edits', () => {
    const decision = decideLinkedFileSync({
      local: baselineSheet,
      fileText: externalEdited,
      baselineText: baseline,
      fileName: 'kaela.json',
    });
    assert.equal(decision.kind, 'load');
    if (decision.kind === 'load') assert.equal(decision.sheet.niveau, '7');
  });

  test('never overwrites local edits when both sides changed', () => {
    const decision = decideLinkedFileSync({
      local: localEdited,
      fileText: externalEdited,
      baselineText: baseline,
      fileName: 'kaela.json',
    });
    assert.equal(decision.kind, 'conflict');
    if (decision.kind === 'conflict') {
      assert.equal(decision.conflict.fileName, 'kaela.json');
      assert.equal(decision.conflict.file.text, externalEdited);
    }
  });

  test('treats an unreadable external file as a conflict only when local edits exist', () => {
    const corrupt = '{broken';
    assert.throws(() => decideLinkedFileSync({
      local: baselineSheet, fileText: corrupt, baselineText: baseline, fileName: 'kaela.json',
    }), SyntaxError);
    assert.equal(decideLinkedFileSync({
      local: localEdited, fileText: corrupt, baselineText: baseline, fileName: 'kaela.json',
    }).kind, 'conflict');
  });
});
