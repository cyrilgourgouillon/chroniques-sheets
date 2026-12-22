import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import { DEFAULT_TILE_LAYOUT, normalizeTileLayout } from '@/shared/sheet/tileLayout';
import {
  fillColumns, hiddenBlocks, hideBlock, layoutOfColumns, nudgeBlock, placeBlock, type PageColumns,
} from './pageColumns';

const columns: PageColumns = { left: ['armes', 'capacites'], right: ['sorts', 'header'] };

test('older pages keep their columns, and their wide blocks go where there is room', () => {
  const filled = fillColumns({ notes: 'Une ligne' }, DEFAULT_TILE_LAYOUT);
  assert.deepEqual(filled.left.slice(0, 2), ['armes', 'capacites']);
  assert.deepEqual(filled.right.slice(0, 3), ['sorts', 'equipement', 'maitrises']);
  assert.deepEqual(hiddenBlocks(filled), []);

  // A spellbook makes the right column longer: the story and the notes go left.
  const spells = Object.fromEntries(Array.from({ length: 8 }, (_, index) => [`sort${index + 1}_nom`, 'Sort']));
  assert.deepEqual(fillColumns(spells, DEFAULT_TILE_LAYOUT).left, ['armes', 'capacites', 'header', 'notes', 'quetes']);
});

test('what was hidden stays hidden', () => {
  const layout = normalizeTileLayout({
    top: ['header'], left: ['armes'], right: ['sorts'], bottom: [],
  });
  assert.deepEqual(hiddenBlocks(fillColumns({}, layout)), ['capacites', 'equipement', 'maitrises', 'quetes', 'notes']);
});

test('an arranged page survives the format, with the blocks that older versions expect', () => {
  const page: PageColumns = { left: ['quetes', 'header', 'armes'], right: ['equipement', 'sorts'] };
  const layout = layoutOfColumns(page, { checks: true, coins: true });
  assert.deepEqual(layout, {
    top: ['caracteristiques'], left: ['combat', 'quetes', 'header', 'armes'], right: ['equipement', 'pieces', 'emplacements_sorts', 'sorts'], bottom: [],
  });
  const read = normalizeTileLayout(JSON.parse(JSON.stringify(layout)));
  assert.deepEqual(fillColumns({ notes: 'x'.repeat(4000) }, read), page);
  assert.equal(layoutOfColumns(page, { checks: false, coins: false }).top.length, 0);
});

describe('moving blocks', () => {
  test('places a block among the others', () => {
    assert.deepEqual(placeBlock(columns, 'armes', 'right', 1), { left: ['capacites'], right: ['sorts', 'armes', 'header'] });
    assert.deepEqual(placeBlock(columns, 'notes', 'left', 9).left, ['armes', 'capacites', 'notes']);
    assert.equal(placeBlock(columns, 'armes', 'left', 0), columns);
  });

  test('follows the arrows, and stops at the ends', () => {
    assert.deepEqual(nudgeBlock(columns, 'armes', 'down').left, ['capacites', 'armes']);
    assert.deepEqual(nudgeBlock(columns, 'capacites', 'right').right, ['sorts', 'capacites', 'header']);
    assert.equal(nudgeBlock(columns, 'armes', 'up'), columns);
    assert.equal(nudgeBlock(columns, 'armes', 'left'), columns);
  });

  test('hides a block, except the story older versions always show', () => {
    assert.deepEqual(hideBlock(columns, 'sorts').right, ['header']);
    assert.equal(hideBlock(columns, 'header'), columns);
  });
});
