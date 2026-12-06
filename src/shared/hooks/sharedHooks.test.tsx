import assert from 'node:assert/strict';
import test, { afterEach, describe } from 'node:test';
import { installDom } from '@/test/dom';

const window = installDom();
const { act, cleanup, renderHook } = await import('@testing-library/react');
const { createElement } = await import('react');
const { SheetContext } = await import('@/shared/sheet/SheetContext');
const { useListRows } = await import('./useListRows');
const { useListFolding } = await import('./useListFolding');
const { useArmedAction } = await import('./useArmedAction');
const { useTileLayout } = await import('./useTileLayout');
const { WEAPONS, INVENTORY } = await import('@/shared/sheet/sheetLists');

function wrapperFor(data) {
  const state = { data };
  const Wrapper = ({ children }) => {
    const value = {
      data: state.data,
      update: (name, next) => { state.data = { ...state.data, [name]: next }; },
      apply: (transform) => { state.data = transform(state.data); },
      actionHistory: [],
      rollback: () => {},
    };
    return createElement(SheetContext.Provider, { value }, children);
  };
  return { state, Wrapper };
}

afterEach(() => cleanup());

describe('useListRows', () => {
  test('adds, removes and reorders rows through apply', () => {
    const { state, Wrapper } = wrapperFor({ inventaire_lignes: '2', inventaire1_nom: 'A', inventaire2_nom: 'B' });
    const { result, rerender } = renderHook(() => useListRows(INVENTORY), { wrapper: Wrapper });

    assert.equal(result.current.rowCount, 2);
    assert.equal(result.current.removable, true);
    assert.equal(result.current.isRowEmpty(0), false);

    act(() => result.current.startOrdering());
    assert.equal(result.current.isOrdering, true);
    act(() => result.current.moveRow(0, 1));
    assert.deepEqual(result.current.order, [1, 0]);
    act(() => result.current.moveRow(0, -1));
    assert.deepEqual(result.current.order, [1, 0]);
    act(() => result.current.cancelOrdering());
    assert.equal(result.current.isOrdering, false);

    act(() => result.current.startOrdering());
    act(() => result.current.moveRow(0, 1));
    act(() => result.current.saveOrdering());
    rerender();
    assert.equal(state.data.inventaire1_nom, 'B');
    assert.equal(state.data.inventaire2_nom, 'A');
    assert.equal(result.current.rowCount, 2);

    act(() => result.current.addRow());
    rerender();
    assert.equal(result.current.rowCount, 3);

    act(() => result.current.removeRow(0));
    rerender();
    assert.equal(state.data.inventaire1_nom, 'A');
    assert.equal(state.data.inventaire2_nom, undefined);
  });

  test('keeps the last row and ignores invalid orders', () => {
    const { state, Wrapper } = wrapperFor({});
    const { result } = renderHook(() => useListRows(INVENTORY), { wrapper: Wrapper });
    assert.equal(result.current.rowCount, 1);
    assert.equal(result.current.removable, false);

    act(() => result.current.startOrdering());
    act(() => result.current.moveRow(0, 1));
    act(() => result.current.saveOrdering());
    assert.equal(result.current.isOrdering, false);
    assert.equal(state.data.inventaire_lignes, undefined);
  });
});

describe('useListFolding', () => {
  test('counts and toggles every row fold flag', () => {
    const { state, Wrapper } = wrapperFor({ arme1_replie: 'true' });
    const { result } = renderHook(() => useListFolding(WEAPONS, 3), { wrapper: Wrapper });
    assert.equal(result.current.foldedCount, 1);

    act(() => result.current.foldAll());
    assert.equal(state.data.arme1_replie, 'true');
    assert.equal(state.data.arme2_replie, 'true');
    assert.equal(state.data.arme3_replie, 'true');

    act(() => result.current.unfoldAll());
    assert.equal(state.data.arme1_replie, 'false');
  });
});

describe('useArmedAction', () => {
  test('runs on the first click when disabled and on the second when armed', () => {
    let runs = 0;
    const action = () => { runs += 1; };
    const direct = renderHook(() => useArmedAction(action, { enabled: false }));
    act(() => direct.result.current.trigger());
    assert.equal(runs, 1);

    const armed = renderHook(() => useArmedAction(action));
    act(() => armed.result.current.trigger());
    assert.equal(armed.result.current.armed, true);
    assert.equal(runs, 1);
    act(() => armed.result.current.trigger());
    assert.equal(armed.result.current.armed, false);
    assert.equal(runs, 2);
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
    const { Wrapper } = wrapperFor({ tile_layout: { top: ['header', 'armes'] } });
    const { result } = renderHook(() => useTileLayout(), { wrapper: Wrapper });
    assert.deepEqual(result.current.top, ['header', 'armes']);
    assert.deepEqual(result.current.left, []);
  });
});
