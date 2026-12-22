import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import { normalizeTileLayout } from './tileLayout';

describe('tileLayout', () => {
  test('should migrate legacy order into wide and side placements when no current layout exists', () => {
    const layout = normalizeTileLayout(
      null,
      ['sorts', 'notes', 'combat'],
      { sorts: 'left', combat: 'right' },
      { sorts: true, notes: true },
    );

    assert.deepEqual(layout, {
      top: ['header', 'sorts'],
      left: ['armes', 'capacites', 'pieces'],
      right: ['combat', 'emplacements_sorts', 'equipement', 'maitrises'],
      bottom: ['notes', 'caracteristiques', 'quetes'],
    });
  });

  test('should discard unknown and repeated tiles and place required wide tiles when normalizing current groups', () => {
    const layout = normalizeTileLayout({
      top: ['notes', 'header', 'header', 'missing'],
      left: ['combat', 'notes', 'caracteristiques', 'sorts'],
      right: ['sorts', 'armes'],
      bottom: ['notes', 'quetes'],
    });

    assert.deepEqual(layout, {
      top: ['header', 'notes', 'caracteristiques'],
      left: ['combat', 'sorts'],
      right: ['armes'],
      bottom: ['quetes'],
    });
  });

  test('should migrate legacy wide groups into top and bottom when using the earlier layout shape', () => {
    const layout = normalizeTileLayout({
      wide: ['notes', 'header', 'caracteristiques', 'quetes'],
      left: ['combat', 'caracteristiques'],
      right: ['sorts', 'unknown'],
    });

    assert.deepEqual(layout, {
      top: ['header', 'notes'],
      left: ['combat'],
      right: ['sorts'],
      bottom: ['caracteristiques', 'quetes'],
    });
  });

  test('should keep the story of the character where the current page puts it, and first where older ones did', () => {
    const placed = normalizeTileLayout({
      top: ['caracteristiques'], left: ['armes', 'header'], right: ['sorts'], bottom: [],
    });
    assert.deepEqual(placed, {
      top: ['caracteristiques'], left: ['armes', 'header'], right: ['sorts'], bottom: [],
    });
    assert.deepEqual(normalizeTileLayout({ top: ['caracteristiques'], left: ['armes'] }).top, ['header', 'caracteristiques']);
  });
});
