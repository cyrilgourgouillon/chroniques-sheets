import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  afterDeathSave, afterLongRest, currentRound, DEATH_SAVE_ACTION, endFight, nextTurn, restAction, spendPart, startFight, withCondition, withDeathSaveMarks, withEffect, withExhaustion, type TurnPart,
} from '@/features/character/model';
import { weaponRolls } from '@/features/combat/model';
import {
  checkRequest, expressionRequest, performRoll, withReroll, withSecondD20, type Roll, type RollRequest,
} from '@/features/dice/model';
import { updatePreferences } from '@/shared/preferences';
import {
  afterConcentrationSave, changeHitPoints, concentrateOn, getSheetActionMergeKey, getSheetChanges, recordSheetAction, setHitPoints, type SheetHistoryEntry,
} from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import {
  callEclipse, findEverySet, findEverything, forgetCollection, getCollection, hasFoundAll, hasNews, hasNotebook, leftToFind, normalizeCollection, recordDeeds, recordRace, recordTower, remember, usedCode, withDeeds, withEverything, type Collection,
} from './collectionStore';
import {
  countHighestBlows, deedsOfChange, deedsOfRoll, FINDS, followFight, FOUND_SETS, GIVEN_SETS, isLongFight, LINKED_FILE, nearnessOfCat, RAREST_SET, SETS_BEFORE_OPAL, sinceLastLook, type Deeds, type Fight,
} from './deeds';
import { KEEPSAKES } from './keepsakes';

const SHEET: SheetData = {
  points_vie_actuel: '10', points_vie_max: '20', dexterite: '16', arme1_nom: 'Rapière', arme1_degats_de: '1d8', arme1_caracteristique: 'dexterite',
};
const NOTHING: Collection = {
  found: [], hasCat: false, cat: { name: '', coat: 'grey', collar: 'none' }, memories: {}, race: null, tower: null, eclipse: null, lastSight: null, deeds: {}, themes: [], fights: {}, clues: false, read: 0,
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

function entryOf(before: SheetData, after: SheetData, action?: string): SheetHistoryEntry<SheetData> {
  const changes = getSheetChanges(before, after);
  return {
    id: 'one', timestamp: 0, mergeKey: getSheetActionMergeKey(changes, action), before, changes,
  };
}

const counted = (deeds: Deeds): Deeds => Object.fromEntries(Object.entries(deeds).filter(([, count]) => count));
const changed = (before: SheetData, transform: (data: SheetData) => SheetData, action?: string) => counted(deedsOfChange(entryOf(before, transform(before), action)));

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

test('a second d20 thrown afterwards changes everything too, but nothing falls together', () => {
  const late = (first: number, second: number) => {
    const roll = rolled(checkRequest('Test'), [first, 20]);
    const { random } = Math;
    Math.random = () => (second - 0.5) / 20;
    try {
      return deedsOfRoll(withSecondD20(roll, 'avantage'), ON_SCREEN);
    } finally {
      Math.random = random;
    }
  };
  const {
    naturalOnes, naturalTwenties, twists, conjunctions,
  } = late(1, 20);
  assert.deepEqual([naturalOnes, naturalTwenties, twists, conjunctions], [0, 1, 1, 0]);
  // The 1 that fell first was counted when it did.
  assert.deepEqual([late(1, 1).naturalOnes, late(12, 5).naturalTwenties], [0, 0]);
});

test('a die thrown again adds what it does, and nothing of what the others had done', () => {
  const again = (roll: Roll, place: number, value: number, sides: number) => {
    const { random } = Math;
    Math.random = () => (value - 0.5) / sides;
    try {
      return deedsOfRoll(withReroll(roll, place), ON_SCREEN);
    } finally {
      Math.random = random;
    }
  };
  const { attackAndDamage } = weaponRolls(SHEET, 0);
  const request = attackAndDamage('avantage');
  assert.ok(request);
  // The advantage wiped out a 1, and the blow was at its highest: both are known already.
  const roll = rolled(request, [1, 20], [14, 20], [8, 8]);
  assert.deepEqual([deedsOfRoll(roll, ON_SCREEN).twists, deedsOfRoll(roll, ON_SCREEN).highestBlows], [1, 1]);
  const { twists, highestBlows, naturalTwenties } = again(roll, 1, 20, 20);
  assert.deepEqual([twists, highestBlows, naturalTwenties], [0, 0, 1]);
  assert.equal(again(rolled(request, [9, 20], [14, 20], [3, 8]), 2, 8, 8).highestBlows, 1);
  // Two dice that did not fall together stop no sky.
  assert.equal(again(rolled(checkRequest('Test', 0, 'avantage'), [1, 20], [5, 20]), 1, 20, 20).conjunctions, 0);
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
});

test('each new effect on a character counts, and the same one again once it is gone', () => {
  const poisoned = withCondition(SHEET, 'poisoned', true);
  assert.deepEqual(changed(SHEET, () => poisoned), { afflictions: 1 });
  assert.deepEqual(changed(poisoned, (data) => withEffect(withExhaustion(data, 1), 'Bénédiction', 10)), { afflictions: 2 });
  // Lost, made longer or made worse: nothing new has stuck.
  assert.deepEqual(changed(poisoned, (data) => withCondition(data, 'poisoned', false)), {});
  assert.deepEqual(changed(withEffect(SHEET, 'Bénédiction', 3), (data) => withEffect(data, 'Bénédiction', 10)), {});
  assert.deepEqual(changed(withExhaustion(SHEET, 1), (data) => withExhaustion(data, 3)), {});
  // Held by its caster, a spell is no effect.
  assert.deepEqual(changed(SHEET, (data) => concentrateOn(data, 'Hâte')), {});
});

test('the last line of the help earns its set at once', () => {
  assert.deepEqual(withDeeds(NOTHING, { lastLines: 1 }).earned, ['forgotten']);
  assert.deepEqual([withDeeds(NOTHING, { afflictions: 3 }).earned, withDeeds(NOTHING, { afflictions: 4 }).earned], [[], ['jelly']]);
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
  /** Plays these rounds, each one with the parts it spends, and gives back the round in which the fight became a long one. */
  const longFrom = (...rounds: (readonly TurnPart[])[]) => {
    let sheet = SHEET;
    let fight: Fight | null = null;
    const play = (transform: (data: SheetData) => SheetData) => {
      const next = transform(sheet);
      fight = followFight(fight, entryOf(sheet, next));
      sheet = next;
    };
    play(startFight);
    const reached = rounds.map((parts) => {
      parts.forEach((part) => play((data) => spendPart(data, part)));
      play(nextTurn);
      return isLongFight(fight) ? currentRound(sheet) : null;
    }).find((round) => round !== null);
    // Nothing of it is written on the sheet.
    assert.deepEqual(endFight(sheet), SHEET);
    play(endFight);
    assert.equal(fight, null);
    return reached;
  };
  const turns = (count: number, ...parts: TurnPart[]) => Array.from({ length: count }, () => parts);
  assert.equal(longFrom(...turns(7, 'action'), ['bonus'], ['reaction']), 10);
  assert.equal(longFrom(...turns(9, 'action')), undefined);
  assert.equal(longFrom(...turns(11, 'action'), ['bonus', 'reaction']), 13);
  assert.equal(longFrom([], ...turns(12, 'action', 'bonus', 'reaction')), undefined);
  assert.equal(longFrom(...turns(8, 'action', 'bonus', 'reaction'), [], ...turns(4, 'action')), undefined);
});

test('a turn taken back does not cost the fight, a round nobody saw does', () => {
  const third: SheetData = { ...SHEET, tour: '3', tour_action: 'true' };
  const next = entryOf(third, nextTurn(third));
  assert.deepEqual(followFight({ round: 5, parts: ['bonus'] }, next), { round: 4, parts: ['action', 'bonus'] });
  assert.equal(followFight({ round: 2, parts: ['bonus'] }, next), null);
  // Followed from another device, or started before the notebook looked.
  assert.equal(followFight(null, next), null);
});

test('any touch to the portrait counts, and quick ones as many times as they are made', () => {
  const FIELDS = ['race', 'gender', 'skin_color', 'hair_color', 'hair_style', 'beard_style', 'shirt_style', 'shirt_color', 'trousers_style', 'trousers_color', 'hat_style', 'hat_color', 'weapon', 'scene'];
  FIELDS.forEach((field) => assert.deepEqual(changed(SHEET, (data) => ({ ...data, [`avatar_${field}`]: 'other' })), { touches: 1 }, field));
  // A whole style at once is one gesture, and so is taking it back.
  assert.deepEqual(changed(SHEET, (data) => ({ ...data, ...Object.fromEntries(FIELDS.map((field) => [`avatar_${field}`, 'other'])) })), { touches: 1 });
  // The history keeps quick changes of a field in one line.
  const first = entryOf(SHEET, { ...SHEET, avatar_hair_color: 'black' }, 'hair');
  const [second] = recordSheetAction([first], entryOf({ ...SHEET, avatar_hair_color: 'black' }, { ...SHEET, avatar_hair_color: 'blond' }, 'hair'), true);
  const [third] = recordSheetAction([second], entryOf({ ...SHEET, avatar_hair_color: 'blond' }, { ...SHEET, avatar_hair_color: 'black' }, 'hair'), true);
  assert.deepEqual([first.id, second.id], [second.id, third.id]);
  const looks = [[first, undefined], [second, first], [third, second]] as const;
  looks.forEach(([change, known]) => {
    const step = sinceLastLook(change, known);
    assert.ok(step);
    assert.deepEqual(counted(deedsOfChange(step)), { touches: 1 });
  });
  assert.equal(sinceLastLook(third, third), null);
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

test('a death save that holds after two failures earns kintsugi, a companion who heals does not', () => {
  const marked = (failures: number, successes: number): SheetData => withDeathSaveMarks(withDeathSaveMarks({ ...SHEET, points_vie_actuel: '0' }, 'mort_echecs', failures), 'mort_succes', successes);
  const escapes = (before: SheetData, transform: (data: SheetData) => SheetData, action?: string) => deedsOfChange(entryOf(before, transform(before), action)).narrowEscapes;
  const save = (natural: number) => (data: SheetData) => afterDeathSave(data, natural);
  assert.equal(escapes(marked(2, 2), save(14), DEATH_SAVE_ACTION), 1);
  // Marked by hand, for those who throw real dice.
  assert.equal(escapes(marked(2, 2), (data) => withDeathSaveMarks(data, 'mort_succes', 3)), 1);
  assert.equal(escapes(marked(2, 0), save(20), DEATH_SAVE_ACTION), 1);
  // A single hit point given back looks the same on the sheet: it is not the same story.
  assert.equal(escapes(marked(2, 2), (data) => changeHitPoints(data, 'heal', 1)), 0);
  assert.equal(escapes(marked(2, 1), save(14), DEATH_SAVE_ACTION), 0);
  assert.equal(escapes(marked(1, 2), save(14), DEATH_SAVE_ACTION), 0);
  assert.equal(escapes(marked(1, 1), save(20), DEATH_SAVE_ACTION), 0);
  assert.equal(escapes(marked(2, 2), save(4), DEATH_SAVE_ACTION), 0);
  assert.deepEqual(withDeeds(NOTHING, { narrowEscapes: 1 }).earned, ['kintsugi']);
});

test('a 1 and a 20 in the same roll of the sheet earn the rarest set, either way', () => {
  const conjunctions = (request: RollRequest | null, ...values: number[]) => deedsOfRoll(rolled(request, ...values.map((value): [number, number] => [value, 20])), ON_SCREEN).conjunctions;
  assert.equal(conjunctions(checkRequest('Test', 0, 'avantage'), 1, 20), 1);
  assert.equal(conjunctions(checkRequest('Test', 0, 'desavantage'), 20, 1), 1);
  assert.equal(conjunctions(checkRequest('Test', 0, 'avantage'), 20, 20), 0);
  assert.equal(conjunctions(checkRequest('Test', 0, 'avantage'), 19, 1), 0);
  assert.equal(conjunctions({ ...checkRequest('Test', 0, 'avantage'), repeat: 3 }, 4, 9, 20, 1, 7, 7), 1);
  // Side by side in two attacks, they have not met.
  assert.equal(conjunctions({ ...checkRequest('Test', 0, 'avantage'), repeat: 2 }, 4, 1, 20, 7), 0);
  assert.equal(conjunctions(expressionRequest('d20', { mode: 'avantage' }), 1, 20), 0);
  assert.equal(conjunctions(expressionRequest('2d20', { fromSheet: true }), 1, 20), 0);
  assert.deepEqual(withDeeds(NOTHING, { conjunctions: 1 }).earned, [RAREST_SET]);
});

test('whoever had already called the eclipse has the page of the ritual, and nothing else gives it', () => {
  const eclipse = { by: 'ritual', on: '2026-12-23T10:00:00.000Z', who: 'Kaela' };
  assert.deepEqual(normalizeCollection({ found: ['eclipse'], eclipse }).memories, { ritual: { on: eclipse.on, who: 'Kaela' } });
  assert.deepEqual(normalizeCollection({ found: ['eclipse'], eclipse: { ...eclipse, by: 'luck' } }).memories, {});
  const all = withEverything(NOTHING, { on: eclipse.on, who: 'Kaela' });
  assert.equal(all.memories.ritual, undefined);
  assert.equal(leftToFind(all), 0);
});

test('the commands are counted for the statistics, though they give no dice', () => {
  const { collection, earned } = withDeeds(NOTHING, { commands: 30 });
  assert.deepEqual([collection.deeds.commands, earned], [30, []]);
  assert.equal(normalizeCollection({ deeds: { commands: 30 } }).deeds.commands, 30);
});

test('neither the box nor the old code gives the rarest set, and nobody is asked to have it', () => {
  assert.equal(GIVEN_SETS.includes(RAREST_SET), false);
  assert.equal(GIVEN_SETS.length, FOUND_SETS.length - 1);
  const today = { on: '2026-12-23T10:00:00.000Z', who: 'Kaela' };
  const all = withEverything(NOTHING, today);
  assert.equal(all.found.includes(RAREST_SET), false);
  assert.deepEqual([leftToFind(all), hasFoundAll(all), usedCode(all)], [0, true, true]);
  // Whoever had it keeps it.
  assert.equal(withEverything({ ...NOTHING, found: [RAREST_SET] }, today).found.includes(RAREST_SET), true);
  // Found one by one, without the code, that is everything too.
  const { code, ...others } = all.memories;
  const byHand = { ...all, memories: Object.fromEntries(Object.keys(others).map((keepsake, index) => [keepsake, { on: `2026-12-22T10:00:${10 + index}.000Z`, who: '' }])) };
  assert.ok(code);
  assert.deepEqual([hasFoundAll(byHand), usedCode(byHand)], [true, false]);
  // Typed once there was nothing left to find, it opened nothing.
  assert.equal(usedCode({ ...byHand, memories: { ...byHand.memories, code } }), false);
});

test('how the rarest set came is kept, and nothing else gets in', () => {
  const eclipse = { by: 'ritual', on: '2026-12-23T10:00:00.000Z', who: 'Kaela' };
  assert.deepEqual(normalizeCollection({ eclipse }).eclipse, eclipse);
  assert.deepEqual(normalizeCollection({ lastSight: { moment: 'long|Kaela|3', sight: 'bloodMoon' } }).lastSight, { moment: 'long|Kaela|3', sight: 'bloodMoon' });
  assert.equal(normalizeCollection({ lastSight: { moment: 'long|Kaela|3', sight: 'licorne' } }).lastSight, null);
  for (const damaged of [{ ...eclipse, by: 'code' }, { ...eclipse, on: 'hier' }, 'ritual']) assert.equal(normalizeCollection({ eclipse: damaged }).eclipse, null);
});

test('three copies, or a sheet that writes itself to a file', () => {
  assert.deepEqual(withDeeds(withDeeds(NOTHING, { copies: 1 }).collection, { copies: 1 }).earned, []);
  assert.deepEqual(withDeeds(NOTHING, LINKED_FILE).earned, ['paper']);
});

test('the opal comes with the tenth of the others, whichever they are', () => {
  const others = FOUND_SETS.filter((set) => set !== 'opal' && set !== 'code' && set !== 'frost');
  const almost: Collection = { ...NOTHING, found: others.slice(0, 9), deeds: { jsonFixes: 4 } };
  assert.deepEqual(withDeeds(almost, { nights: 1 }).earned, []);
  const done = withDeeds(almost, { jsonFixes: 1 });
  assert.deepEqual(done.earned, ['code', 'opal']);
  assert.equal(done.collection.found.length, 11);
  assert.deepEqual(withDeeds(done.collection, { jsonFixes: 1 }).earned, []);
  assert.ok(FOUND_SETS.length - 1 > SETS_BEFORE_OPAL);
});

test('a cat comes at the tenth night, and stays', () => {
  const almost = withDeeds({ ...NOTHING, found: FOUND_SETS }, { nights: 9 }).collection;
  assert.equal(almost.hasCat, false);
  const arrived = withDeeds(almost, { nights: 1 }).collection;
  assert.equal(arrived.hasCat, true);
  assert.equal(withDeeds(arrived, { nights: 1 }).collection.hasCat, true);
});

test('everything can be revealed at once, without touching what was already found', () => {
  const nox = { on: '2026-12-20T10:00:00.000Z', who: 'Isolde' };
  const today = { on: '2026-12-23T10:00:00.000Z', who: 'Kaela' };
  const started = {
    ...NOTHING, found: FOUND_SETS.slice(0, 1), memories: { nox }, deeds: { nights: 2 },
  };
  // The black sun takes the rarest dice, and the ritual calls them: they are not expected either.
  assert.equal(leftToFind(NOTHING), GIVEN_SETS.length + KEEPSAKES.length - 2);
  assert.equal(leftToFind(started), leftToFind(NOTHING) - 2);
  const all = withEverything(started, today);
  assert.equal(all.memories.totality, undefined);
  assert.equal(leftToFind(all), 0);
  assert.deepEqual([all.memories.nox, all.memories.dog, all.hasCat], [nox, today, true]);
  // Nothing was earned: the counts go on from where they were.
  assert.deepEqual(all.deeds, { nights: 2 });
  assert.deepEqual(withDeeds(all, { nights: 1 }).earned, []);
});

test('every set but the first can be found, and a damaged memory is not', () => {
  assert.equal(FOUND_SETS.length, FINDS.length);
  assert.equal(FOUND_SETS.includes('gems'), false);
  assert.deepEqual(normalizeCollection({ found: ['ember', 'unknown', 3], deeds: { naturalOnes: 2, nights: 'x', returns: -1 } }), {
    ...NOTHING, found: ['ember'], deeds: { naturalOnes: 2 }, read: 1,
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

test('what was found since the notebook was last opened is news, and nothing else', () => {
  const today = { on: '2026-12-23T10:00:00.000Z', who: 'Kaela' };
  assert.equal(hasNews(NOTHING), false);
  assert.equal(hasNews(withDeeds(NOTHING, { naturalOnes: 10 }).collection), true);
  assert.equal(hasNews(withDeeds(NOTHING, { naturalOnes: 9 }).collection), false);
  assert.equal(hasNews({ ...NOTHING, memories: { nox: today }, read: 1 }), false);
  // The cat has a single page, with or without its date.
  assert.equal(hasNews({
    ...NOTHING, hasCat: true, memories: { cat: today }, read: 1,
  }), false);
  // Finds from before this was counted had all been announced.
  assert.equal(hasNews(normalizeCollection({ found: ['ember'], memories: { nox: today } })), false);
  assert.equal(hasNews(normalizeCollection({ found: ['ember'], memories: { nox: today }, read: 1 })), true);
});

test('the notebook appears with the first find, and a find leaves the cat and its pages alone', () => {
  assert.equal(hasNotebook(NOTHING), false);
  assert.equal(hasNotebook({ ...NOTHING, hasCat: true }), true);
  const before: Collection = { ...NOTHING, cat: { name: 'Moustache', coat: 'black', collar: 'red' }, memories: { yeepee: { on: '2026-12-22T10:00:00.000Z', who: '' } } };
  assert.equal(hasNotebook(before), true);
  const { collection } = withDeeds(before, { naturalOnes: 1 });
  assert.deepEqual([collection.cat, collection.memories], [before.cat, before.memories]);
});

test('only the best of each small game is kept, with the name of who did it', () => {
  forgetCollection();
  recordTower(7, ' Isolde ');
  recordTower(5, 'Kaela');
  recordRace(120, 'Kaela');
  recordRace(120, 'Isolde');
  assert.deepEqual([getCollection().tower, getCollection().race], [{ dice: 7, who: 'Isolde' }, { metres: 120, who: 'Kaela' }]);
  // Nothing but whole numbers is read back.
  for (const tower of [null, 'high', { dice: 0, who: 'x' }, { dice: 2.5 }, { dice: '9' }, {}]) assert.equal(normalizeCollection({ tower }).tower, null);
  assert.deepEqual(normalizeCollection({ tower: { dice: 4, who: 12 } }).tower, { dice: 4, who: '' });
  forgetCollection();
});

test('the plain sheet writes nothing, whoever asks, and starts again where it stopped', () => {
  const before = getCollection();
  const doEverything = () => {
    recordDeeds({ naturalTwenties: 99, nights: 99 }, 'Isolde');
    remember('moth', 'Isolde');
    recordRace(120, 'Isolde');
    recordTower(9, 'Isolde');
    callEclipse('Isolde');
    findEverySet();
    findEverything('Isolde');
  };
  updatePreferences({ plainSheet: true });
  doEverything();
  assert.equal(getCollection(), before);
  updatePreferences({ plainSheet: false });
  assert.equal(getCollection(), before);
  doEverything();
  assert.notDeepEqual(getCollection(), before);
  forgetCollection();
});
