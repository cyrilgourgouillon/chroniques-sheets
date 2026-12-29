import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { installDom } from '@/test/dom';

installDom();

let preferences: typeof import('./preferences');
let load = 0;

beforeEach(async () => {
  localStorage.clear();
  load += 1;
  preferences = await import(`./preferences?load=${load}`);
});

test('reads and writes the preferences of the browser', () => {
  assert.deepEqual(preferences.getPreferences(), preferences.DEFAULT_PREFERENCES);
  preferences.updatePreferences({
    diceSize: 150, manualDiceThrow: true, criticalEffects: false, darkTiles: true, askRollMode: false, keepAwake: true, keyShortcuts: false, animatedDice: false, plainSheet: true,
  });
  assert.equal(preferences.getPreferences().diceSize, 150);
  assert.equal(preferences.getPreferences().criticalEffects, false);
  assert.equal(preferences.getPreferences().darkTiles, true);
  assert.equal(preferences.getPreferences().askRollMode, false);
  assert.equal(preferences.getPreferences().keepAwake, true);
  assert.equal(preferences.getPreferences().keyShortcuts, false);
  assert.equal(preferences.getPreferences().animatedDice, false);
  assert.equal(preferences.getPreferences().plainSheet, true);
  assert.equal(JSON.parse(localStorage.getItem('perso_preferences')!).manualDiceThrow, true);
});

test('keeps the settings of the sheet in use before the update, only once', () => {
  preferences.adoptSheetPreferences({
    reduce_motion: 'true', dismiss_dice_on_click: 'false', dice_throw_power: '140', dice_size: '900', nom_personnage: 'Kaela',
  });
  assert.deepEqual(preferences.getPreferences(), {
    ...preferences.DEFAULT_PREFERENCES, reduceMotion: true, dismissDiceOnClick: false, diceThrowPower: 140, diceSize: 200,
  });
  preferences.adoptSheetPreferences({ reduce_motion: 'false' });
  assert.equal(preferences.getPreferences().reduceMotion, true);
});

test('falls back to the defaults for unreadable values', () => {
  const { normalizePreferences, DEFAULT_PREFERENCES } = preferences;
  assert.deepEqual(normalizePreferences({
    reduceMotion: 'maybe', manualDiceThrow: '', diceThrowPower: '', diceSpinPower: 'fast', diceSize: Number.NaN,
  }), DEFAULT_PREFERENCES);
  assert.equal(normalizePreferences({ diceSize: -5 }).diceSize, 50);
  assert.equal(normalizePreferences({ diceSpinPower: 900 }).diceSpinPower, 300);
});
