import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  afterLongRest, nextTurn, restAction, startFight,
} from '@/features/character/model';
import { weaponRolls } from '@/features/combat/model';
import {
  checkRequest, expressionRequest, performRoll, type Roll, type RollRequest,
} from '@/features/dice/model';
import {
  changeHitPoints, getSheetActionMergeKey, getSheetChanges, recordSheetAction, MAX_HISTORY_ENTRIES, rollbackSheetHistory, type SheetHistoryEntry,
} from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import { followHistory, type CountedChange } from './followHistory';
import {
  changeContribution, emptySession, rollContribution, withContribution, type SessionStats,
} from './sessionStats';
import { currentSession, normalizeSession } from './sessionStore';
import { countedLines, sessionLength } from './sessionText';
import { sessionTitle } from './sessionTitle';

const SHEET: SheetData = {
  niveau: '5', points_vie_actuel: '30', points_vie_max: '40', points_vie_temp: '5', po: '20', px: '100', dexterite: '16', arme1_nom: 'Rapière', arme1_degats_de: '1d8', arme1_caracteristique: 'dexterite',
};

/** Rolls with these faces, in order. */
function rolled(request: RollRequest | null, ...faces: [value: number, sides: number][]): Roll {
  assert.ok(request);
  const { random } = Math;
  Math.random = () => {
    const [value, sides] = faces.shift() ?? [1, 1];
    return (value - 0.5) / sides;
  };
  try {
    return performRoll(request);
  } finally {
    Math.random = random;
  }
}

let ids = 0;
/** One more change of the sheet, as the history records it. */
function act(history: SheetHistoryEntry<SheetData>[], before: SheetData, transform: (data: SheetData) => SheetData, action?: string) {
  const after = transform(before);
  const changes = getSheetChanges(before, after);
  ids += 1;
  return {
    after,
    history: recordSheetAction(history, {
      id: String(ids), timestamp: ids * 5000, mergeKey: getSheetActionMergeKey(changes, action), before, changes,
    }, false),
  };
}
const contributionOf = (transform: (data: SheetData) => SheetData, before: SheetData = SHEET, action: string | undefined = undefined) => changeContribution(act([], before, transform, action).history[0]);
const nonZero = (counted: object) => Object.fromEntries(Object.entries(counted).filter(([, value]) => value));

test('counts the d20s that are kept, and the damage of the weapons', () => {
  assert.deepEqual(nonZero(rollContribution(rolled(checkRequest('Discrétion', 3, 'avantage'), [1, 20], [20, 20]))), {
    rolls: 1, d20Count: 1, d20Total: 20, triumphs: 1,
  });
  const { attackAndDamage } = weaponRolls(SHEET, 0);
  const critical = rolled(attackAndDamage('normal'), [20, 20], [6, 8]);
  assert.deepEqual(rollContribution(critical).bestHit, { total: 9, source: 'Rapière' });
  assert.equal(rollContribution(critical).damageDealt, 9);
  // The dice that complete a critical hit show its whole damage: only the rest is new.
  const completed = rollContribution(rolled(critical.followUp ?? null, [8, 8]));
  assert.deepEqual(completed.bestHit, { total: 17, source: 'Rapière' });
  assert.equal(completed.damageDealt, 8);
});

test('a spell is known by the kind of damage it names, and healing is not damage', () => {
  const dealt = (name: string, expression: string, ...faces: [number, number][]) => rollContribution(rolled(expressionRequest(expression, { name }), ...faces)).damageDealt;
  assert.equal(dealt('Moquerie cruelle · Psychique', '2d4', [3, 4], [4, 4]), 7);
  assert.equal(dealt('Boule de feu', '1d6', [6, 6]), 6);
  assert.equal(dealt('Mot de guérison · Soins', '1d4', [4, 4]), 0);
  assert.equal(dealt('Test de Force', '1d20+3', [12, 20]), 0);
});

test('a series counts each of its attacks', () => {
  const { attackAndDamage } = weaponRolls(SHEET, 0);
  const request = attackAndDamage('normal');
  const series = rollContribution(rolled(request && { ...request, repeat: 2 }, [15, 20], [4, 8], [1, 20]));
  assert.deepEqual([series.rolls, series.d20Count, series.failures, series.damageDealt, series.bestHit?.total], [1, 2, 1, 7, 7]);
});

test('reads the wounds, the money and the turns in the changes of the sheet', () => {
  assert.deepEqual(nonZero(contributionOf((data) => changeHitPoints(data, 'damage', 12))), { damageTaken: 12 });
  assert.deepEqual(nonZero(contributionOf((data) => changeHitPoints(data, 'damage', 99))), { damageTaken: 35, falls: 1 });
  assert.deepEqual(nonZero(contributionOf((data) => changeHitPoints(data, 'heal', 99))), { healed: 10 });
  assert.deepEqual(nonZero(contributionOf((data) => ({
    ...data, po: '8', pa: '5', px: '400',
  }))), { copper: -1150, experience: 300 });
  assert.deepEqual(nonZero(contributionOf((data) => ({ ...data, emplacement_sort_1_1: 'true' }))), { slots: 1 });
  assert.deepEqual(nonZero(contributionOf(startFight)), { rounds: 1, fights: 1 });
  assert.deepEqual(nonZero(contributionOf(nextTurn, startFight(SHEET))), { rounds: 1 });
});

test('neither a night, a level nor another sheet is part of the count', () => {
  assert.deepEqual(contributionOf(afterLongRest, SHEET, restAction('long')), {});
  assert.deepEqual(nonZero(contributionOf((data) => ({ ...data, points_vie_max: '48', points_vie_actuel: '38' }))), {});
  const [entry] = act([], SHEET, () => ({ points_vie_actuel: '1' })).history;
  assert.deepEqual(changeContribution({ ...entry, label: 'Fiche remplacée' }), {});
});

test('what is undone is taken back, and what only leaves the history stays', () => {
  let known: CountedChange[] = [];
  let stats: SessionStats = emptySession(0);
  const look = (history: SheetHistoryEntry<SheetData>[]) => {
    const { changes, takenBack, added } = followHistory(known, history);
    known = changes;
    stats = takenBack.reduce<SessionStats>((sum, part) => withContribution(sum, part, -1), stats);
    stats = added.reduce<SessionStats>((sum, part) => withContribution(sum, part), stats);
  };
  const hit = (data: SheetData) => changeHitPoints(data, 'damage', 4);
  const first = act([], SHEET, hit);
  look(first.history);
  const second = act(first.history, first.after, hit);
  look(second.history);
  assert.equal(stats.damageTaken, 8);
  look(rollbackSheetHistory({ done: second.history, undone: [] }, second.history[0].id)!.done);
  assert.equal(stats.damageTaken, 4);
  // Many changes later, the first ones are gone from the history.
  const many = MAX_HISTORY_ENTRIES + 10;
  let current = first;
  for (let turn = 0; turn < many; turn += 1) {
    current = act(current.history, { ...current.after, points_vie_actuel: '30' }, hit);
    look(current.history);
  }
  assert.equal(stats.damageTaken, 4 + many * 4);
  look([]);
  assert.equal(stats.damageTaken, 4 + 10 * 4);
});

test('a new session starts after a long pause, and a damaged one is not read', () => {
  const evening = { ...emptySession(1000), rolls: 12 };
  assert.equal(currentSession(evening, 1000 + 4 * 3_600_000), evening);
  assert.equal(currentSession(evening, 1000 + 6 * 3_600_000).rolls, 0);
  assert.equal(normalizeSession({ rolls: 3 }), null);
  assert.deepEqual(normalizeSession({
    startedAt: 1, updatedAt: 2, rolls: 'x', triumphs: 2, bestHit: { total: 'y' },
  }), { ...emptySession(1), updatedAt: 2, triumphs: 2 });
});

test('the title says what stood out', () => {
  const titleOf = (counted: Partial<SessionStats>) => sessionTitle({ ...emptySession(0), rolls: 10, ...counted }, { level: 5, maximum: 40 }).titleKey;
  assert.equal(titleOf({}), 'titleJack');
  assert.equal(titleOf({ triumphs: 3, failures: 1 }), 'titleDarling');
  assert.equal(titleOf({ triumphs: 1, failures: 3 }), 'titleScapegoat');
  assert.equal(titleOf({ d20Count: 10, d20Total: 60 }), 'titleUnlucky');
  assert.equal(titleOf({ falls: 2, damageTaken: 45 }), 'titleUnkillable');
  assert.equal(titleOf({ damageDealt: 120 }), 'titleForceOfNature');
  assert.equal(titleOf({ copper: -9000 }), 'titleSpender');
});

test('the card never holds more than six lines, and leaves out what did not happen', () => {
  const full = {
    ...emptySession(0), rolls: 9, d20Count: 4, d20Total: 50, damageDealt: 20, damageTaken: 10, healed: 5, falls: 1, slots: 2, rounds: 4, copper: 500, experience: 100,
  };
  assert.equal(countedLines(full).length, 6);
  assert.deepEqual(countedLines({ ...emptySession(0), rolls: 2, copper: 40 }), [{ value: '2', label: 'jets lancés' }]);
  assert.deepEqual([sessionLength(full), sessionLength({ ...full, updatedAt: 25 * 60_000 }), sessionLength({ ...full, updatedAt: 185 * 60_000 })], ['', '25 min', '3 h 05']);
});
