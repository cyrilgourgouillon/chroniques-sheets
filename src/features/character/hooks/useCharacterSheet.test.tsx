import assert from 'node:assert/strict';
import test, { afterEach, beforeEach, describe } from 'node:test';
import { installDom } from '@/test/dom';

const window = installDom();
const { act, cleanup, renderHook } = await import('@testing-library/react');
const { useCharacterSheet } = await import('./useCharacterSheet');
const { readStorage, STORAGE_KEY } = await import('@/shared/sheet/model');

const flush = () => act(async () => { await new Promise((resolve) => { setTimeout(resolve, 280); }); });
const flushSync = () => act(async () => { await Promise.resolve(); });

beforeEach(() => window.localStorage.clear());
afterEach(() => cleanup());

describe('useCharacterSheet', { concurrency: false }, () => {
  test('restores a valid saved sheet', () => {
    const { result } = renderHook(() => useCharacterSheet());
    act(() => result.current.update('nom_personnage', 'Kaela'));
    assert.equal(result.current.data.nom_personnage, 'Kaela');
  });

  test('saves edits and marks a failed write dirty before retrying it', async () => {
    const notices: string[] = [];
    const { result } = renderHook(() => useCharacterSheet({ notify: (message) => notices.push(message) }));
    const { setItem } = window.Storage.prototype;
    let fail = true;
    window.Storage.prototype.setItem = function setItemWithFailure(key, value) {
      if (fail && key === STORAGE_KEY) throw new DOMException('full', 'QuotaExceededError');
      return setItem.call(this, key, value);
    };
    try {
      act(() => result.current.update('nom_personnage', 'Kaela'));
      await flush();
      assert.equal(result.current.saveFailed, true);
      assert.match(notices.at(-1) ?? '', /Sauvegarde impossible/);
      assert.equal(readStorage().kind, 'empty');

      // No new edit is needed: the failed state remains retryable.
      fail = false;
      act(() => result.current.retrySave());
      await flushSync();
      assert.equal(result.current.saveFailed, false);
      assert.equal(readStorage().kind, 'ok');
      assert.match(notices.at(-1) ?? '', /Sauvegarde rétablie/);
    } finally {
      window.Storage.prototype.setItem = setItem;
    }
  });

  test('preserves an unreadable payload and only overwrites it after a decision', async () => {
    window.localStorage.setItem(STORAGE_KEY, '{broken');
    const { result } = renderHook(() => useCharacterSheet());

    assert.equal(result.current.corruptRecovery?.raw, '{broken');
    assert.equal(result.current.corruptRecovery?.preserved, true);
    assert.equal(window.localStorage.getItem('perso_sheet_corrompu'), '{broken');
    assert.equal(result.current.data.nom_personnage, undefined);

    act(() => result.current.update('nom_personnage', 'Nouvelle'));
    assert.equal(window.localStorage.getItem(STORAGE_KEY), '{broken');
    await act(async () => { await new Promise((resolve) => { setTimeout(resolve, 280); }); });

    await act(async () => {
      result.current.discardCorruptRecovery();
      await new Promise((resolve) => { setTimeout(resolve, 400); });
    });
    assert.equal(result.current.corruptRecovery, null);
    assert.notEqual(window.localStorage.getItem(STORAGE_KEY), '{broken');
  });

  test('replaces the whole sheet on import and rolls back history', () => {
    const { result } = renderHook(() => useCharacterSheet());
    act(() => result.current.update('nom_personnage', 'Kaela'));
    act(() => result.current.update('niveau', '6'));
    assert.equal(result.current.actionHistory.length, 2);

    const first = result.current.actionHistory.at(-1)!;
    act(() => result.current.rollback(first.id));
    assert.equal(result.current.data.nom_personnage, undefined);
    assert.equal(result.current.actionHistory.length, 0);

    act(() => result.current.replace({ nom_personnage: 'Importée' }));
    assert.equal(result.current.data.nom_personnage, 'Importée');
  });

  test('adopts a sheet saved by another tab', () => {
    const { result } = renderHook(() => useCharacterSheet());
    act(() => result.current.update('nom_personnage', 'Locale'));

    const event = new window.StorageEvent('storage', {
      key: STORAGE_KEY,
      newValue: JSON.stringify({ nom_personnage: 'Autre onglet' }),
      storageArea: window.localStorage,
    });
    act(() => { window.dispatchEvent(event); });

    assert.equal(result.current.data.nom_personnage, 'Autre onglet');
    assert.equal(result.current.actionHistory.length, 0);
  });

  test('ignores malformed storage events and other keys', () => {
    const { result } = renderHook(() => useCharacterSheet());
    act(() => result.current.update('nom_personnage', 'Locale'));

    act(() => {
      window.dispatchEvent(new window.StorageEvent('storage', {
        key: 'other', newValue: '{}', storageArea: window.localStorage,
      }));
      window.dispatchEvent(new window.StorageEvent('storage', {
        key: STORAGE_KEY, newValue: '{broken', storageArea: window.localStorage,
      }));
    });

    assert.equal(result.current.data.nom_personnage, 'Locale');
  });
});
