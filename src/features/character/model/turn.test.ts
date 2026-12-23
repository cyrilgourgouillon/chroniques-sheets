import assert from 'node:assert/strict';
import test from 'node:test';
import {
  concentrateOn, concentrationSpell, endConcentration, roundsLeft, withRounds,
} from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import { hasCondition, withCondition } from './conditions';
import {
  activeEffects, effectState, withEffect, withoutEffect,
} from './effects';
import { afterLongRest, afterShortRest } from './rest';
import {
  currentRound, endFight, endingText, isPartSpent, nextTurn, spendPart, startFight, TURN_PARTS,
} from './turn';

const spent = (data: SheetData) => TURN_PARTS.filter((part) => isPartSpent(data, part));

test('counts nothing outside a fight', () => {
  const sheet = { niveau: '5' };
  assert.equal(currentRound(sheet), null);
  assert.equal(spendPart(sheet, 'action'), sheet);
  assert.equal(nextTurn(sheet), sheet);
  assert.equal(endFight(sheet), sheet);
});

test('a new turn gives everything back, and the end of the fight leaves no trace', () => {
  const fighting = spendPart(spendPart(startFight({ niveau: '5' }), 'action'), 'reaction');
  assert.deepEqual(spent(fighting), ['action', 'reaction']);
  assert.equal(spendPart(fighting, null), fighting);
  const next = nextTurn(fighting);
  assert.equal(currentRound(next), 2);
  assert.deepEqual(spent(next), []);
  assert.deepEqual(endFight(fighting), { niveau: '5' });
});

test('what lasts has one round less each turn, then ends', () => {
  let sheet: SheetData = startFight({});
  sheet = withRounds(withCondition(sheet, 'poisoned', true), 'poisoned', 1);
  sheet = withRounds(concentrateOn(sheet, 'Hâte'), 'concentration', 2);
  sheet = withEffect(withEffect(sheet, 'Rage', 2), 'Malédiction');
  assert.match(endingText(sheet), /Empoisonné/);
  sheet = nextTurn(sheet);
  assert.equal(hasCondition(sheet, 'poisoned'), false);
  assert.equal(roundsLeft(sheet, 'concentration'), 1);
  assert.equal(roundsLeft(sheet, effectState('Rage')), 1);
  sheet = nextTurn(sheet);
  assert.equal(concentrationSpell(sheet), '');
  assert.deepEqual(activeEffects(sheet), ['Malédiction']);
  assert.equal(endingText(sheet), '');
  assert.equal('durees' in sheet, false);
});

test('a state let go forgets its rounds', () => {
  const poisoned = withRounds(withCondition({}, 'poisoned', true), 'poisoned', 3);
  assert.deepEqual(withCondition(poisoned, 'poisoned', false), {});
  const held = withRounds(concentrateOn({}, 'Hâte'), 'concentration', 5);
  assert.deepEqual(endConcentration(held), {});
  assert.equal(roundsLeft(concentrateOn(held, 'Vol'), 'concentration'), null);
  assert.deepEqual(withoutEffect(withEffect({}, ' Rage ', 10), 'Rage'), {});
});

test('a rest outlasts what is counted in rounds, and only that', () => {
  const sheet = withEffect(withEffect(spendPart(startFight({}), 'bonus'), 'Rage', 4), 'Malédiction');
  for (const rest of [afterShortRest, afterLongRest]) {
    const rested = rest(sheet);
    assert.equal(currentRound(rested), null);
    assert.deepEqual(spent(rested), []);
    assert.deepEqual(activeEffects(rested), ['Malédiction']);
  }
});

test('reads whatever a file holds', () => {
  assert.deepEqual(activeEffects({ effets: ['Rage', '', 'Rage', 4, null] }), ['Rage', '4']);
  assert.deepEqual(activeEffects({ effets: 'Rage' }), []);
  assert.equal(roundsLeft({ durees: ['3'] }, '0'), null);
  assert.equal(roundsLeft({ durees: { poisoned: '3' } }, 'poisoned'), 3);
  assert.equal(roundsLeft({ durees: { poisoned: -3 } }, 'poisoned'), null);
  assert.equal(currentRound({ tour: 'abc' }), null);
});
