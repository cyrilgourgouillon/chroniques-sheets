import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  DEFAULT_TILE_LAYOUT,
  TILE_CATALOG,
  canPlaceTile,
  hiddenTiles,
  hideTile,
  normalizeTileLayout,
  nudgeTile,
  placeTile,
  showTile,
  type TileLayout,
} from './tileLayout';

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

  test('should report catalog tiles not placed in the layout when some sections are hidden', () => {
    const layout: TileLayout = {
      top: DEFAULT_TILE_LAYOUT.top,
      left: DEFAULT_TILE_LAYOUT.left,
      right: DEFAULT_TILE_LAYOUT.right,
      bottom: ['notes'],
    };
    const hidden = hiddenTiles({
      ...layout,
    }).map(({ id }) => id);
    const visible = [...layout.top, ...layout.left, ...layout.right, ...layout.bottom];

    assert.deepEqual(hidden, ['quetes']);
    assert.equal(hidden.length + visible.length, TILE_CATALOG.length);
  });
});

describe('moving blocks', () => {
  const layout: TileLayout = {
    top: ['header', 'caracteristiques'], left: ['combat', 'armes'], right: ['sorts'], bottom: ['notes'],
  };

  test('places a block among the others, below the identity', () => {
    assert.deepEqual(placeTile(layout, 'armes', 'right', 0).right, ['armes', 'sorts']);
    assert.deepEqual(placeTile(layout, 'armes', 'top', 0).top, ['header', 'armes', 'caracteristiques']);
    assert.deepEqual(placeTile(layout, 'quetes', 'bottom', 9).bottom, ['notes', 'quetes']);
    assert.equal(placeTile(layout, 'armes', 'left', 1), layout);
  });

  test('refuses what a block cannot do', () => {
    assert.equal(canPlaceTile('header', 'bottom'), false);
    assert.equal(canPlaceTile('caracteristiques', 'left'), false);
    assert.equal(placeTile(layout, 'caracteristiques', 'left', 0), layout);
    assert.equal(hideTile(layout, 'header'), layout);
  });

  test('goes on into the next part when an arrow reaches the end', () => {
    assert.deepEqual(nudgeTile(layout, 'armes', 'up').left, ['armes', 'combat']);
    assert.deepEqual(nudgeTile(layout, 'armes', 'down').bottom, ['armes', 'notes']);
    assert.deepEqual(nudgeTile(layout, 'combat', 'up').top, ['header', 'caracteristiques', 'combat']);
    assert.deepEqual(nudgeTile(layout, 'sorts', 'left').left, ['sorts', 'combat', 'armes']);
    assert.deepEqual(nudgeTile(layout, 'notes', 'up').left, ['combat', 'armes', 'notes']);
    assert.deepEqual(nudgeTile(layout, 'caracteristiques', 'down').bottom, ['caracteristiques', 'notes']);
    assert.equal(nudgeTile(layout, 'caracteristiques', 'up'), layout);
    assert.equal(nudgeTile(layout, 'notes', 'down'), layout);
  });

  test('hides a block, then shows it where it belongs', () => {
    const without = hideTile(layout, 'armes');
    assert.deepEqual(without.left, ['combat']);
    assert.deepEqual(showTile(without, 'armes').left, ['combat', 'armes']);
    assert.deepEqual(showTile(layout, 'quetes').bottom, ['notes', 'quetes']);
  });
});
