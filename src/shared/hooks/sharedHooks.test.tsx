import type { ReactNode } from 'react';
import type { SheetContextValue } from '@/shared/sheet/SheetContext';
import type { SheetData } from '@/shared/sheet/types';
import assert from 'node:assert/strict';
import test, { afterEach, describe } from 'node:test';
import { installDom } from '@/test/dom';

const window = installDom();
const { act, cleanup, renderHook } = await import('@testing-library/react');
const { createElement } = await import('react');
const { SheetContext } = await import('@/shared/sheet/SheetContext');
const { useArmedAction } = await import('./useArmedAction');
const { useTileLayout } = await import('./useTileLayout');

function wrapperFor(data: SheetData) {
  const value: SheetContextValue = {
    data, update: () => {}, apply: () => {}, actionHistory: [], rollback: () => {},
  };
  return ({ children }: { children: ReactNode }) => createElement(SheetContext.Provider, { value }, children);
}

afterEach(() => cleanup());

describe('useArmedAction', () => {
  test('runs on the second click', () => {
    let runs = 0;
    const action = () => { runs += 1; };
    const armed = renderHook(() => useArmedAction(action));
    act(() => armed.result.current.trigger());
    assert.equal(armed.result.current.armed, true);
    assert.equal(runs, 0);
    act(() => armed.result.current.trigger());
    assert.equal(armed.result.current.armed, false);
    assert.equal(runs, 1);
    act(() => armed.result.current.disarm());
  });

  test('disarms itself after the timeout', async () => {
    const armed = renderHook(() => useArmedAction(() => {}, { timeout: 10 }));
    act(() => armed.result.current.trigger());
    assert.equal(armed.result.current.armed, true);
    await act(async () => { await new Promise((resolve) => { setTimeout(resolve, 25); }); });
    assert.equal(armed.result.current.armed, false);
  });
});

describe('useTileLayout', () => {
  test('reads and normalizes layout settings from the sheet context', () => {
    const { result } = renderHook(() => useTileLayout(), { wrapper: wrapperFor({ tile_layout: { top: ['header', 'armes'] } }) });
    assert.deepEqual(result.current.top, ['header', 'armes']);
    assert.deepEqual(result.current.left, []);
  });
});
