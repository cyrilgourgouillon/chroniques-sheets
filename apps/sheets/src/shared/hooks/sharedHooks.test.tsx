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
const { useOutsideClick } = await import('./useOutsideClick');
const { useScreenAwake } = await import('./useScreenAwake');
const { useTileLayout } = await import('./useTileLayout');

function wrapperFor(data: SheetData) {
  const value: SheetContextValue = {
    data, update: () => {}, apply: () => {}, actionHistory: [], undoneActions: [], rollback: () => {}, redo: () => {},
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

describe('useOutsideClick', () => {
  test('hears a click on the page, not one that began in the box, over the page, or from the keyboard', () => {
    const { document } = window;
    document.body.innerHTML = '<main><button>Page</button></main><aside><p>Panneau</p></aside><div popover="manual"><button>Dés</button></div>';
    const [page, inside, over] = ['main button', 'aside p', 'div button'].map((selector) => document.querySelector(selector) as HTMLElement);
    const box = { current: document.querySelector('aside') as HTMLElement };
    let heard = 0;
    const onOutside = () => { heard += 1; };
    const press = (from: HTMLElement, to = from) => {
      from.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true, button: 0 }));
      to.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    };
    const { rerender } = renderHook(({ enabled }) => useOutsideClick(box, onOutside, enabled), { initialProps: { enabled: true } });
    press(inside);
    press(over);
    // Text selected in the box, up to the page.
    press(inside, page);
    page.click();
    assert.equal(heard, 0);
    press(page);
    assert.equal(heard, 1);
    rerender({ enabled: false });
    press(page);
    assert.equal(heard, 1);
  });
});

describe('useScreenAwake', () => {
  test('asks again after a refusal or a hidden page, but never twice at once, and lets the screen go', async () => {
    const locks: { released: boolean; release: () => Promise<void> }[] = [];
    let isRefused = true;
    let requests = 0;
    const request = async () => {
      requests += 1;
      // As Safari does until the page is touched.
      if (isRefused) throw new Error('NotAllowedError');
      const lock = { released: false, release: async () => { lock.released = true; } };
      locks.push(lock);
      return lock;
    };
    Object.defineProperty(window.navigator, 'wakeLock', { configurable: true, value: { request } });
    const settle = () => act(async () => { await new Promise((resolve) => { setTimeout(resolve); }); });
    const { rerender } = renderHook(({ isWanted }) => useScreenAwake(isWanted), { initialProps: { isWanted: false } });
    await settle();
    assert.equal(requests, 0);
    rerender({ isWanted: true });
    await settle();
    assert.deepEqual([requests, locks.length], [1, 0]);
    isRefused = false;
    window.document.body.click();
    window.document.body.click();
    await settle();
    window.document.body.click();
    await settle();
    assert.deepEqual([requests, locks.length], [2, 1]);
    // The browser takes it back when the page is hidden.
    locks[0].released = true;
    window.document.dispatchEvent(new window.Event('visibilitychange'));
    await settle();
    assert.equal(locks.length, 2);
    rerender({ isWanted: false });
    await settle();
    assert.equal(locks[1].released, true);
    window.document.body.click();
    await settle();
    assert.equal(locks.length, 2);
    Reflect.deleteProperty(window.navigator, 'wakeLock');
  });
});

describe('useTileLayout', () => {
  test('reads and normalizes layout settings from the sheet context', () => {
    const { result } = renderHook(() => useTileLayout(), { wrapper: wrapperFor({ tile_layout: { top: ['header', 'armes'] } }) });
    assert.deepEqual(result.current.top, ['header', 'armes']);
    assert.deepEqual(result.current.left, []);
  });
});
