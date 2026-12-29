import assert from 'node:assert/strict';
import test from 'node:test';
import { afterLongRest, afterShortRest } from '@/features/character/model';
import { restChanges } from './restChanges';

const tired = {
  niveau: '3',
  points_vie_actuel: '4',
  points_vie_max: '24',
  points_vie_temp: '2',
  des_vie: '1d8',
  des_vie_max: '3d8',
  emplacement_sort_1_1: 'true',
  mort_echecs_1: 'true',
  capacite1: 'Second souffle',
  capacite1_usages_depenses: '1',
  capacite1_recup_court: 'all',
  capacite1_recup_long: 'all',
  capacite2: 'Fougue',
};

test('a long rest announces all it gives back', () => {
  assert.deepEqual(restChanges(tired, afterLongRest(tired)).map(({ label, before, after }) => `${label} ${before} → ${after}`), [
    'Points de vie 4 → 24',
    'Points de vie temporaires 2 → 0',
    'Dés de vie 1 / 3 → 3 / 3',
    'Emplacements de niveau 1 3 / 4 → 4 / 4',
    'Second souffle 0 / 1 → 1 / 1',
    'Jets de sauvegarde contre la mort, échecs 1 → 0',
  ]);
});

test('a short rest only announces what it changes', () => {
  assert.deepEqual(restChanges(tired, afterShortRest(tired)).map(({ label }) => label), ['Second souffle', 'Jets de sauvegarde contre la mort, échecs']);
  assert.deepEqual(restChanges({}, afterShortRest({})), []);
});
