import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { placesOf } from './places';

test('a row leads to its card, then to its block', () => {
  assert.deepEqual(placesOf(['weapons', '1', 'nom']), ['[data-field="arme2_nom"]', '#section-armes']);
  assert.deepEqual(placesOf(['spells', 'known', '0', 'notes']), ['[data-field="sort1_nom"]', '#section-sorts']);
  assert.deepEqual(placesOf(['spellSlots', 'levels', '0', 'level']), ['#section-sorts']);
  assert.deepEqual(placesOf(['characteristics', 'savingThrows', 'force']), ['[data-field="force"]', '#section-caracteristiques']);
});

test('a value that only a window changes leads to the button of that window', () => {
  assert.deepEqual(placesOf(['combat', 'size']), ['#sheet-band .shield']);
  assert.deepEqual(placesOf(['spells', 'casting', 'ability']), ['#section-sorts .fact-button']);
  assert.deepEqual(placesOf(['characteristics', 'skills', 'arcanes', 'proficient']), ['[data-skill="arcanes"]', '#section-competences']);
  assert.deepEqual(placesOf(['character', 'background', 'bond']), ['[data-field="lien"]', '#section-header']);
  assert.deepEqual(placesOf(['character', 'background', 'historySkillNotes']), ['#section-header']);
});

test('every part of a sheet has a place, but what the page does not show', () => {
  const sheet = JSON.parse(readFileSync('docs/exemple-personnage.json', 'utf8')) as Record<string, unknown>;
  const nowhere = Object.keys(sheet).filter((key) => !placesOf([key, '0', 'x']).length);
  assert.deepEqual(nowhere.sort(), ['favoriteRolls', 'other', 'settings']);
  // The fields of the portrait that are in there lead to it, as the others do.
  assert.ok(Object.keys(sheet.other as object).every((key) => placesOf(['other', key]).join() === placesOf(['character', 'appearance', 'avatar', 'race']).join()));
});
