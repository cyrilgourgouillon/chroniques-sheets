import type { ReactNode } from 'react';
import assert from 'node:assert/strict';
import test, { afterEach, beforeEach } from 'node:test';
import type { Pose } from '@/features/appearance';
import { changeHitPoints, type SheetHistoryEntry } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import { installDom } from '@/test/dom';

const window = installDom();
const { act, cleanup, renderHook } = await import('@testing-library/react');
const { createElement } = await import('react');
const { DiceContext } = await import('@/features/dice/context/DiceContext');
const { SheetContext } = await import('@/shared/sheet/SheetContext');
const { getSheetChanges } = await import('@/shared/sheet/model');
const { useLiveliness } = await import('./useLiveliness');

/** Only one timer waits at a time: the hook goes from one pose to the next. */
let next: (() => void) | null = null;
const { setTimeout: usual, clearTimeout: usualClear, matchMedia } = window;

beforeEach(() => {
  Object.assign(window, {
    setTimeout: (run: () => void) => { next = run; return 1; },
    clearTimeout: () => { next = null; },
    matchMedia: () => ({ matches: false }),
  });
});
afterEach(() => {
  cleanup();
  Object.assign(window, { setTimeout: usual, clearTimeout: usualClear, matchMedia });
});

const SHEET: SheetData = { points_vie_max: '30', points_vie_actuel: '20' };

interface Table {
  data: SheetData;
  actionHistory: SheetHistoryEntry<SheetData>[];
  lastRoll?: { id: number; critical: 'reussite' | 'echec' | null };
}

function sitDown(initial: Table) {
  let table = initial;
  const wrapper = ({ children }: { children: ReactNode }) => createElement(
    DiceContext.Provider,
    { value: { lastRoll: table.lastRoll ?? null, rolling: false } as never },
    createElement(SheetContext.Provider, {
      value: {
        ...table, undoneActions: [], update: () => {}, apply: () => {}, rollback: () => {}, redo: () => {},
      },
    }, children),
  );
  const hook = renderHook(() => useLiveliness(), { wrapper });
  return {
    show: (change: Partial<Table>) => {
      table = { ...table, ...change };
      act(() => hook.rerender());
    },
    /** The poses of what is going on, up to the first one at rest. */
    live: () => {
      const poses: Pose[] = [];
      for (let count = 0; count < 80; count += 1) {
        const run = next;
        next = null;
        act(() => run?.());
        const { current: pose } = hook.result;
        if (pose.eyes === 'open' && !pose.happening && !pose.lift && (!pose.candles || pose.candles.lit === undefined)) break;
        poses.push(pose);
      }
      return poses;
    },
  };
}

let ids = 0;
const changed = (data: SheetData, change: (sheet: SheetData) => SheetData) => {
  const after = change(data);
  ids += 1;
  return {
    data: after,
    entry: {
      id: `${ids}`, timestamp: ids, before: data, changes: getSheetChanges(data, after), mergeKey: null,
    },
  };
};

test('a blow makes the character wince, once, and not again when what followed is undone', () => {
  const table = sitDown({ data: SHEET, actionHistory: [] });
  assert.deepEqual(table.live(), []);
  const blow = changed(SHEET, (sheet) => changeHitPoints(sheet, 'damage', 4));
  table.show({ data: blow.data, actionHistory: [blow.entry] });
  const poses = table.live();
  assert.equal(poses[0].isStruck, true);
  assert.ok(poses.every(({ eyes }) => eyes === 'wincing'));

  const note = changed(blow.data, (sheet) => ({ ...sheet, notes: 'Aïe' }));
  table.show({ data: note.data, actionHistory: [note.entry, blow.entry] });
  assert.deepEqual(table.live(), []);
  table.show({ data: blow.data, actionHistory: [blow.entry] });
  assert.deepEqual(table.live(), []);
});

test('at 0 hit points the candles are lit, then nothing but their flames moves until the character wakes up', () => {
  const table = sitDown({ data: SHEET, actionHistory: [] });
  const fall = changed(SHEET, (sheet) => changeHitPoints(sheet, 'damage', 40));
  table.show({ data: fall.data, actionHistory: [fall.entry] });
  const poses = table.live();
  assert.ok(poses.some(({ happening }) => happening?.kind === 'falling' && happening.at === 1));
  assert.deepEqual(poses.slice(-4).map(({ candles }) => candles?.lit), [0, 1, 2, 3]);
  // A throw does not reach the character.
  table.show({ lastRoll: { id: 7, critical: 'echec' } });
  assert.deepEqual(table.live(), []);

  const care = changed(fall.data, (sheet) => changeHitPoints(sheet, 'heal', 3));
  table.show({ data: care.data, actionHistory: [care.entry, fall.entry] });
  assert.equal(table.live()[0].happening?.kind, 'waking');
});

test('a natural 20 is a joy and a natural 1 a shame, even before anything else has changed', () => {
  const table = sitDown({ data: SHEET, actionHistory: [], lastRoll: { id: 1, critical: 'reussite' } });
  // Rolled before the portrait was in sight.
  assert.deepEqual(table.live(), []);
  table.show({ lastRoll: { id: 2, critical: 'reussite' } });
  assert.ok(table.live().every(({ eyes }) => eyes === 'happy'));
  table.show({ lastRoll: { id: 3, critical: 'echec' } });
  assert.ok(table.live().some(({ happening }) => happening?.kind === 'ashamed'));
  table.show({ lastRoll: { id: 4, critical: null } });
  assert.deepEqual(table.live(), []);
});
