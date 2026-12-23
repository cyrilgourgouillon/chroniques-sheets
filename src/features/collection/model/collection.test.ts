import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  afterDeathSave, afterLongRest, nextTurn, restAction, spendPart, startFight, TURN_PARTS,
} from '@/features/character/model';
import { weaponRolls } from '@/features/combat/model';
import {
  checkRequest, expressionRequest, performRoll, type Roll, type RollRequest,
} from '@/features/dice/model';
import {
  afterConcentrationSave, changeHitPoints, concentrateOn, getSheetActionMergeKey, getSheetChanges, setHitPoints, type SheetHistoryEntry,
} from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import {
  hasNotebook, normalizeCollection, withDeeds, type Collection,
} from './collectionStore';
import {
  countHighestBlows, deedsOfChange, deedsOfRoll, FINDS, FOUND_SETS, LINKED_FILE, nearnessOfCat, SETS_BEFORE_OPAL, type Deeds,
} from './deeds';

const SHEET: SheetData = {
  points_vie_actuel: '10', points_vie_max: '20', dexterite: '16', arme1_nom: 'Rapière', arme1_degats_de: '1d8', arme1_caracteristique: 'dexterite',
};
const NOTHING: Collection = {
  found: [], hasCat: false, cat: { name: '', coat: 'grey', collar: 'none' }, memories: {}, race: null, deeds: {}, themes: [],
};
const ON_SCREEN = { theme: 'fighter', isByHand: false };

/** Rolls with these faces, in order. */
function rolled(request: RollRequest | null | undefined, ...faces: [value: number, sides: number][]): Roll {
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

function changed(before: SheetData, transform: (data: SheetData) => SheetData, action?: string): Deeds {
  const changes = getSheetChanges(before, transform(before));
  const entry: SheetHistoryEntry<SheetData> = {
    id: 'one', timestamp: 0, mergeKey: getSheetActionMergeKey(changes, action), before, changes,
  };
  return Object.fromEntries(Object.entries(deedsOfChange(entry)).filter(([, count]) => count));
}

test('natural 1s and 20s count on the die that is kept', () => {
  assert.equal(deedsOfRoll(rolled(checkRequest('Test', 0, 'desavantage'), [1, 20], [20, 20]), ON_SCREEN).naturalOnes, 1);
  assert.equal(deedsOfRoll(rolled(checkRequest('Test', 0, 'desavantage'), [1, 20], [20, 20]), ON_SCREEN).naturalTwenties, 0);
});

test('the second d20 counts when it takes a 1 or a 20 away', () => {
  const twists = (mode: 'normal' | 'avantage' | 'desavantage', ...values: number[]) => deedsOfRoll(rolled(checkRequest('Test', 0, mode), ...values.map((value): [number, number] => [value, 20])), ON_SCREEN).twists;
  assert.equal(twists('avantage', 1, 14), 1);
  assert.equal(twists('avantage', 14, 1), 1);
  assert.equal(twists('desavantage', 20, 6), 1);
  // A 20 kept by an advantage took nothing away, and two 1s changed nothing.
  assert.equal(twists('avantage', 20, 6), 0);
  assert.equal(twists('avantage', 1, 1), 0);
  assert.equal(twists('desavantage', 1, 14), 0);
  assert.equal(twists('normal', 1), 0);
  const series = rolled({ ...checkRequest('Test', 0, 'avantage'), repeat: 3 }, [1, 20], [9, 20], [12, 20], [9, 20], [15, 20], [1, 20]);
  assert.equal(deedsOfRoll(series, ON_SCREEN).twists, 2);
});

test('a blow is at its highest when all its damage dice are, however it is thrown', () => {
  const { attack, attackAndDamage, damage } = weaponRolls(SHEET, 0);
  assert.equal(countHighestBlows(rolled(damage?.normal, [8, 8])), 1);
  assert.equal(countHighestBlows(rolled(damage?.normal, [7, 8])), 0);
  // An attack alone deals nothing yet. After a critical hit, both dice have to be at their highest.
  const hit = rolled(attack('normal'), [20, 20]);
  assert.equal(countHighestBlows(hit), 0);
  assert.equal(countHighestBlows(rolled(hit.followUp, [8, 8], [8, 8])), 1);
  assert.equal(countHighestBlows(rolled(hit.followUp, [8, 8], [7, 8])), 0);
  // Thrown with its attack, the same blow is not counted again once completed.
  const both = rolled(attackAndDamage('normal'), [20, 20], [8, 8]);
  assert.equal(countHighestBlows(both), 1);
  assert.equal(countHighestBlows(rolled(both.followUp, [8, 8])), 0);
  const series = attackAndDamage('normal');
  assert.equal(countHighestBlows(rolled(series && { ...series, repeat: 3 }, [12, 20], [8, 8], [12, 20], [3, 8], [20, 20], [8, 8], [8, 8])), 2);
  // Dice that are not those of a weapon do not count.
  assert.equal(countHighestBlows(rolled(checkRequest('Test'), [20, 20])), 0);
});

test('reads in the changes of the sheet what was lived through', () => {
  assert.deepEqual(changed({ ...SHEET, points_vie_actuel: '0' }, (data) => changeHitPoints(data, 'heal', 4)), { returns: 1 });
  assert.deepEqual(changed(SHEET, (data) => changeHitPoints(data, 'heal', 4)), {});
  // Hit points filled in for the first time are not a return.
  assert.deepEqual(changed({}, (data) => setHitPoints(data, 12)), {});
  const threatened = changeHitPoints(concentrateOn(SHEET, 'Hâte'), 'damage', 4);
  assert.deepEqual(changed(threatened, (data) => afterConcentrationSave(data, 15)), { heldSpells: 1 });
  assert.deepEqual(changed(threatened, (data) => afterConcentrationSave(data, 3)), {});
  assert.deepEqual(changed(SHEET, afterLongRest, restAction('long')), { nights: 1 });
  assert.deepEqual(changed({ ...SHEET, points_vie_actuel: '0' }, afterLongRest, restAction('long')), { nights: 1 });
  const ninth = Array.from({ length: 8 }).reduce<SheetData>((sheet, _, index) => nextTurn(spendPart(sheet, TURN_PARTS[index % 3])), startFight(SHEET));
  assert.deepEqual(changed(spendPart(ninth, 'action'), nextTurn), { longFights: 1 });
  assert.deepEqual(changed(nextTurn(ninth), nextTurn), {});
});

test('free rolls never earn natural extremes or twists, even if named or repeated', () => {
  const free = rolled(expressionRequest('2d20', { name: 'Test' }), [1, 20], [20, 20]);
  assert.equal(deedsOfRoll(free, ON_SCREEN).naturalOnes, undefined);
  assert.equal(deedsOfRoll(free, ON_SCREEN).naturalTwenties, undefined);
  const advantage = rolled(expressionRequest('d20', { mode: 'avantage' }), [1, 20], [13, 20]);
  assert.equal(deedsOfRoll(advantage, ON_SCREEN).twists, 0);
  const sheet = rolled(expressionRequest('d20', { fromSheet: true }), [20, 20]);
  assert.equal(deedsOfRoll(sheet, ON_SCREEN).naturalTwenties, 1);
  const handful = rolled(expressionRequest('2d20', { fromSheet: true }), [1, 20], [20, 20]);
  assert.equal(deedsOfRoll(handful, ON_SCREEN).naturalOnes, undefined);
});

test('steel requires every round to be active and all three kinds of actions in the same fight', () => {
  const skip = Array.from({ length: 8 }).reduce<SheetData>((sheet) => nextTurn(spendPart(sheet, 'action')), nextTurn(startFight(SHEET)));
  assert.deepEqual(changed(spendPart(spendPart(skip, 'bonus'), 'reaction'), nextTurn), {});
  const oneKind = Array.from({ length: 8 }).reduce<SheetData>((sheet) => nextTurn(spendPart(sheet, 'action')), startFight(SHEET));
  assert.deepEqual(changed(spendPart(oneKind, 'action'), nextTurn), {});
  assert.deepEqual(changed(spendPart(spendPart(oneKind, 'bonus'), 'reaction'), nextTurn), { longFights: 1 });
});

test('the cat comes a little closer each night, up to the one it stays', () => {
  assert.deepEqual([nearnessOfCat(0), nearnessOfCat(9), nearnessOfCat(12)], [undefined, 1, 1]);
  const nights = [1, 2, 5, 8].map((night) => nearnessOfCat(night) ?? 0);
  assert.deepEqual(nights, [...nights].sort((one, other) => one - other));
  assert.ok(nights[0] > 0 && nights[3] < 1);
});

test('a set is earned once, when its count is reached', () => {
  const almost = withDeeds(NOTHING, { naturalOnes: 9 });
  assert.deepEqual(almost.earned, []);
  const done = withDeeds(almost.collection, { naturalOnes: 1 });
  assert.deepEqual(done.earned, ['ember']);
  assert.deepEqual(done.collection.found, ['ember']);
  assert.deepEqual(withDeeds(done.collection, { naturalOnes: 1 }).earned, []);
  assert.deepEqual(withDeeds(NOTHING, { highestBlows: 5, naturalTwenties: 10 }).earned, ['dragon', 'obsidian']);
});

test('a throw by hand and a new theme count, the same theme does not count again', () => {
  const roll = rolled(checkRequest('Test'), [7, 20]);
  assert.equal(deedsOfRoll(roll, ON_SCREEN).handThrows, 0);
  assert.equal(deedsOfRoll(roll, { theme: 'bard', isByHand: true }).handThrows, 1);
  const themes = ['fighter', 'bard', 'fighter', 'monk', 'bard', 'druid', 'rogue'];
  const almost = themes.reduce((collection, theme) => withDeeds(collection, deedsOfRoll(roll, { theme, isByHand: false })).collection, NOTHING);
  assert.equal(almost.deeds.themes, 5);
  assert.deepEqual(almost.themes, ['fighter', 'bard', 'monk', 'druid', 'rogue']);
  assert.deepEqual(withDeeds(almost, { theme: 'bard' }).earned, []);
  assert.deepEqual(withDeeds(almost, { theme: 'warlock' }).earned, ['glass']);
});

test('every change of the portrait counts, with one character or several', () => {
  assert.deepEqual(changed(SHEET, (data) => ({ ...data, avatar_hair_style: 'braids' })), { touches: 1 });
  assert.deepEqual(changed(SHEET, (data) => ({ ...data, dexterite: '18' })), {});
  const almost = withDeeds(NOTHING, { touches: 19 });
  assert.deepEqual(almost.earned, []);
  assert.deepEqual(withDeeds(almost.collection, { touches: 1 }).earned, ['pixels']);
});

test('each death save passed counts, not those failed or wiped away', () => {
  const dying: SheetData = { ...SHEET, points_vie_actuel: '0' };
  const saved = afterDeathSave(dying, 14);
  assert.deepEqual(changed(dying, (data) => afterDeathSave(data, 14)), { deathSaves: 1 });
  assert.deepEqual(changed(saved, (data) => afterDeathSave(data, 10)), { deathSaves: 1 });
  assert.deepEqual(changed(saved, (data) => afterDeathSave(data, 4)), {});
  assert.deepEqual(changed(saved, (data) => changeHitPoints(data, 'heal', 4)), { returns: 1 });
  assert.deepEqual(withDeeds({ ...NOTHING, deeds: { deathSaves: 5 } }, { deathSaves: 1 }).earned, ['phylactery']);
});

test('three copies, or a sheet that writes itself to a file', () => {
  assert.deepEqual(withDeeds(withDeeds(NOTHING, { copies: 1 }).collection, { copies: 1 }).earned, []);
  assert.deepEqual(withDeeds(NOTHING, LINKED_FILE).earned, ['paper']);
});

test('the opal comes with the tenth of the others, whichever they are', () => {
  const others = FOUND_SETS.filter((set) => set !== 'opal' && set !== 'code' && set !== 'frost');
  const almost: Collection = { ...NOTHING, found: others.slice(0, 9), deeds: { commands: 24 } };
  assert.deepEqual(withDeeds(almost, { nights: 1 }).earned, []);
  const done = withDeeds(almost, { commands: 1 });
  assert.deepEqual(done.earned, ['code', 'opal']);
  assert.equal(done.collection.found.length, 11);
  assert.deepEqual(withDeeds(done.collection, { commands: 1 }).earned, []);
  assert.ok(FOUND_SETS.length - 1 > SETS_BEFORE_OPAL);
});

test('a cat comes at the tenth night, and stays', () => {
  const almost = withDeeds({ ...NOTHING, found: FOUND_SETS }, { nights: 9 }).collection;
  assert.equal(almost.hasCat, false);
  const arrived = withDeeds(almost, { nights: 1 }).collection;
  assert.equal(arrived.hasCat, true);
  assert.equal(withDeeds(arrived, { nights: 1 }).collection.hasCat, true);
});

test('every set but the first can be found, and a damaged memory is not', () => {
  assert.equal(FOUND_SETS.length, FINDS.length);
  assert.equal(FOUND_SETS.includes('gems'), false);
  assert.deepEqual(normalizeCollection({ found: ['ember', 'unknown', 3], deeds: { naturalOnes: 2, nights: 'x', returns: -1 } }), {
    ...NOTHING, found: ['ember'], deeds: { naturalOnes: 2 },
  });
  // The themes are counted from their list, whatever the number says.
  assert.deepEqual(normalizeCollection({ deeds: { themes: 6 }, themes: ['bard', 'bard', 4, 'monk'] }), { ...NOTHING, deeds: { themes: 2 }, themes: ['bard', 'monk'] });
  assert.equal(normalizeCollection({ hasCat: true }).hasCat, true);
  assert.deepEqual(normalizeCollection('x'), NOTHING);
  assert.deepEqual(normalizeCollection({ race: { metres: 412, who: 'Isolde', pace: 3 } }).race, { metres: 412, who: 'Isolde' });
  for (const race of ['far', { metres: -3, who: 'Isolde' }, { metres: 12.5 }, { who: 'Isolde' }]) assert.equal(normalizeCollection({ race }).race, null);
});

test('the cat and the notebook come back as they were, and nothing else gets in', () => {
  const memory = { on: '2026-12-22T10:00:00.000Z', who: 'Isolde' };
  const kept = normalizeCollection({
    hasCat: true, cat: { name: 'Moustache', coat: 'ginger', collar: 'blue' }, memories: { dragon: memory, moth: { on: 'hier', who: '' }, licorne: memory },
  });
  assert.deepEqual(kept.cat, { name: 'Moustache', coat: 'ginger', collar: 'blue' });
  assert.deepEqual(kept.memories, { dragon: memory });
  assert.deepEqual(normalizeCollection({ cat: { name: 'x'.repeat(200), coat: 'rayé' } }).cat, { name: 'x'.repeat(24), coat: 'grey', collar: 'none' });
});

test('the notebook appears with the first find, and a find leaves the cat and its pages alone', () => {
  assert.equal(hasNotebook(NOTHING), false);
  assert.equal(hasNotebook({ ...NOTHING, hasCat: true }), true);
  const before: Collection = { ...NOTHING, cat: { name: 'Moustache', coat: 'black', collar: 'red' }, memories: { yeepee: { on: '2026-12-22T10:00:00.000Z', who: '' } } };
  assert.equal(hasNotebook(before), true);
  const { collection } = withDeeds(before, { naturalOnes: 1 });
  assert.deepEqual([collection.cat, collection.memories], [before.cat, before.memories]);
});
