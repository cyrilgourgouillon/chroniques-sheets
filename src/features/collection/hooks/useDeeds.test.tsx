import type { ReactNode } from 'react';
import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';
import { restAction } from '@/features/character/model';
import type { SheetHistoryEntry } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import { installDom } from '@/test/dom';

installDom();
const { act, cleanup, renderHook } = await import('@testing-library/react');
const { createElement } = await import('react');
const { DiceContext } = await import('@/features/dice/context/DiceContext');
const { SheetContext } = await import('@/shared/sheet/SheetContext');
const { getSheetChanges } = await import('@/shared/sheet/model');
const { getCollection } = await import('../model/collectionStore');
const { useDeeds } = await import('./useDeeds');

afterEach(() => cleanup());

const TIRED: SheetData = { points_vie_max: '30', points_vie_actuel: '20' };
const RESTED: SheetData = { ...TIRED, points_vie_actuel: '30' };
const night: SheetHistoryEntry<SheetData> = {
  id: 'night', timestamp: 0, mergeKey: `action:${restAction('long')}`, before: TIRED, changes: getSheetChanges(TIRED, RESTED),
};

test('a night that is undone and done again only counts once', () => {
  let table: { data: SheetData; actionHistory: typeof night[]; undoneActions: typeof night[] } = { data: TIRED, actionHistory: [], undoneActions: [] };
  const wrapper = ({ children }: { children: ReactNode }) => createElement(
    DiceContext.Provider,
    { value: { log: [], thrownByHand: null } as never },
    createElement(SheetContext.Provider, {
      value: {
        ...table, update: () => {}, apply: () => {}, rollback: () => {}, redo: () => {},
      },
    }, children),
  );
  const { rerender } = renderHook(() => useDeeds('kaela'), { wrapper });
  const show = (next: typeof table) => {
    table = next;
    act(() => rerender());
    return getCollection().deeds.nights;
  };
  assert.equal(show({ data: RESTED, actionHistory: [night], undoneActions: [] }), 1);
  assert.equal(show({ data: TIRED, actionHistory: [], undoneActions: [night] }), 1);
  assert.equal(show({ data: RESTED, actionHistory: [night], undoneActions: [] }), 1);
});
