import assert from 'node:assert/strict';
import test from 'node:test';
import {
  afterLevelUp, averageHitDie, hasEarnedLevel, levelChoices, levelHitPoints, nextLevel,
} from './levelUp';

test('a level raises the hit points, those left included, and adds a die as the player writes it', () => {
  const grown = (sheet: Record<string, string>) => afterLevelUp({
    niveau: '7', points_vie_max: '52', points_vie_actuel: '38', ...sheet,
  }, { hitPoints: 7, sides: 8 });
  const { niveau, points_vie_max: maximum, points_vie_actuel: current } = grown({});
  assert.deepEqual([niveau, maximum, current], ['8', '59', '45']);
  const dice = (sheet: Record<string, string>) => [grown(sheet).des_vie, grown(sheet).des_vie_max];
  assert.deepEqual(dice({}), [undefined, undefined]);
  assert.deepEqual(dice({ des_vie: '5', des_vie_max: '7' }), ['6', '8']);
  assert.deepEqual(dice({ des_vie: '5d8', des_vie_max: '7d8' }), ['6d8', '8d8']);
  assert.deepEqual(dice({ des_vie: '3d10', des_vie_max: '3d10' }), ['3d10+1d8', '3d10+1d8']);
});

test('hit points nobody filled in stay empty, and level 20 is the last', () => {
  assert.deepEqual(afterLevelUp({ niveau: '1' }, { hitPoints: 7, sides: 8 }), { niveau: '2' });
  const highest = { niveau: '20', px: '999999' };
  assert.equal(nextLevel(highest), null);
  assert.equal(hasEarnedLevel(highest), false);
  assert.equal(afterLevelUp(highest, { hitPoints: 7, sides: 8 }), highest);
});

test('the average die, the constitution, and never less than 1', () => {
  assert.deepEqual([6, 8, 10, 12].map(averageHitDie), [4, 5, 6, 7]);
  assert.equal(levelHitPoints({ constitution: '14' }, 5), 7);
  assert.equal(levelHitPoints({ constitution: '4' }, 1), 1);
});

test('the experience of the sheet tells when a level is earned', () => {
  assert.deepEqual([['1', '299'], ['1', '300'], ['7', '33999'], ['7', '34000'], ['19', '355000'], ['5', '']].map(([niveau, px]) => hasEarnedLevel({ niveau, px })), [false, true, false, true, true, false]);
});

test('each level recalls what is left to choose', () => {
  const improves = (classe: string, niveau: string) => levelChoices({ classe, niveau }).improvement;
  assert.deepEqual([improves('Barde', '4'), improves('Barde', '5'), improves('Guerrière', '6'), improves('Roublard', '10'), improves('Barde', '6')], [true, false, true, true, false]);
  assert.equal(improves('Barde 3 / Guerrier 2', '5'), true);
  assert.equal(levelChoices({ niveau: '3' }).subclass, true);
  assert.equal(levelChoices({ niveau: '3', sous_classe: 'Collège du Savoir' }).subclass, false);
});
