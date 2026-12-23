import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  changeHitPoints, getSheetActionMergeKey, getSheetChanges, setHitPoints,
} from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import { afterLevelUp } from './levelUp';
import { momentOf } from './moments';
import { afterLongRest, afterShortRest, restAction } from './rest';

const SHEET = {
  niveau: '4', points_vie_max: '30', points_vie_actuel: '20', points_vie_temp: '5',
};

function momentIn(before: SheetData, change: (data: SheetData) => SheetData, { action, label }: { action?: string; label?: string } = {}) {
  const after = change(before);
  const changes = getSheetChanges(before, after);
  return momentOf({
    id: 'one', timestamp: 0, before, changes, label, mergeKey: getSheetActionMergeKey(changes, action),
  }, after);
}

test('hit points tell what the character goes through', () => {
  assert.equal(momentIn(SHEET, (data) => changeHitPoints(data, 'damage', 9)), 'blow');
  // Even when the temporary points take it all.
  assert.equal(momentIn(SHEET, (data) => changeHitPoints(data, 'damage', 3)), 'blow');
  assert.equal(momentIn(SHEET, (data) => changeHitPoints(data, 'damage', 40)), 'fall');
  assert.equal(momentIn(SHEET, (data) => changeHitPoints(data, 'heal', 4)), 'healing');
  assert.equal(momentIn({ ...SHEET, points_vie_actuel: '0' }, (data) => changeHitPoints(data, 'heal', 4)), 'waking');
  assert.equal(momentIn(SHEET, (data) => changeHitPoints(data, 'temp', 12)), null);
  assert.equal(momentIn(SHEET, (data) => ({ ...data, notes: 'Rien' })), null);
});

test('a night goes before the points it gives back, a short rest has nothing of its own', () => {
  assert.equal(momentIn(SHEET, afterLongRest, { action: restAction('long') }), 'night');
  assert.equal(momentIn({ ...SHEET, mort_succes_1: 'true' }, afterShortRest, { action: restAction('short') }), null);
});

test('points that were only written down, or came with a level, are neither lost nor healed', () => {
  assert.equal(momentIn({}, (data) => setHitPoints(data, 12)), null);
  assert.equal(momentIn(SHEET, (data) => ({ ...data, points_vie_actuel: '' })), null);
  assert.equal(momentIn(SHEET, (data) => afterLevelUp(data, { hitPoints: 6, sides: 8 })), null);
  assert.equal(momentIn(SHEET, () => ({ points_vie_actuel: '0' }), { label: 'Fiche remplacée' }), null);
});
