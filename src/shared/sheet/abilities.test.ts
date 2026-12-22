import assert from 'node:assert/strict';
import test from 'node:test';
import { t } from '@/shared/i18n';
import { SKILLS, sortSkills } from './abilities';

test('sorts skills alphabetically by name by default', () => {
  assert.deepEqual(
    sortSkills(SKILLS).map(({ labelKey }) => t(labelKey)),
    [...SKILLS].map(({ labelKey }) => t(labelKey)).sort((left, right) => left.localeCompare(right, 'fr', { sensitivity: 'base' })),
  );
});

test('sorts skills by characteristic and then name', () => {
  assert.deepEqual(
    sortSkills(SKILLS, 'ability').map(({ key }) => key),
    [
      'athletisme',
      'acrobaties', 'discretion', 'escamotage',
      'arcanes', 'histoire', 'investigation', 'nature', 'religion',
      'dressage', 'intuition', 'medecine', 'perception', 'survie',
      'intimidation', 'persuasion', 'representation', 'tromperie',
    ],
  );
});
