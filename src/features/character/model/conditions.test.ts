import assert from 'node:assert/strict';
import test from 'node:test';
import {
  concentrateOn, concentrationSpell, parseSheet, serializeSheet,
} from '@/shared/sheet/model';
import {
  activeConditions, CONDITIONS, exhaustionLevel, withCondition, withExhaustion,
} from './conditions';
import { afterLongRest } from './rest';

const names = (data: Parameters<typeof activeConditions>[0]) => activeConditions(data).map(({ value }) => value);

test('conditions are taken and let go, and the sheet forgets those that are over', () => {
  const both = withCondition(withCondition({}, 'poisoned', true), 'prone', true);
  assert.deepEqual(names(both), ['prone', 'poisoned']);
  assert.deepEqual(names(withCondition(both, 'prone', false)), ['poisoned']);
  assert.deepEqual(withCondition(withCondition({}, 'prone', true), 'prone', false), {});
  assert.equal(withCondition(both, 'prone', true), both);
});

test('whatever a file holds, only known conditions are read', () => {
  assert.deepEqual(names({ etats: 'poisoned' }), []);
  assert.deepEqual(names({ etats: ['poisoned', 'constructor', 3, null, 'poisoned'] }), ['poisoned']);
  assert.deepEqual([exhaustionLevel({ epuisement: '9' }), exhaustionLevel({ epuisement: '-2' }), exhaustionLevel({ epuisement: 'beaucoup' })], [6, 0, 0]);
});

test('being unable to act ends the concentration, not being poisoned', () => {
  const held = concentrateOn({}, 'Vol');
  const holds = CONDITIONS.map(({ value }) => value).filter((value) => concentrationSpell(withCondition(held, value, true)));
  assert.deepEqual(holds, ['prone', 'grappled', 'deafened', 'blinded', 'charmed', 'frightened', 'poisoned', 'restrained', 'invisible']);
});

test('a long rest takes one level of exhaustion and the concentration, and leaves the conditions', () => {
  const rested = afterLongRest(concentrateOn(withCondition(withExhaustion({}, 2), 'poisoned', true), 'Vol'));
  assert.deepEqual([exhaustionLevel(rested), concentrationSpell(rested), names(rested)], [1, '', ['poisoned']]);
  assert.equal('epuisement' in afterLongRest(withExhaustion({}, 1)), false);
});

test('conditions, exhaustion and concentration keep their place in the file', () => {
  const sheet = concentrateOn(withExhaustion(withCondition({ nom_personnage: 'Lys' }, 'poisoned', true), 2), 'Vol');
  const file = serializeSheet(sheet);
  assert.deepEqual(JSON.parse(file).combat, { conditions: ['poisoned'], exhaustion: '2', concentration: 'Vol' });
  const read = parseSheet(file, { validateFields: true });
  assert.deepEqual([names(read), exhaustionLevel(read), concentrationSpell(read)], [['poisoned'], 2, 'Vol']);
});
