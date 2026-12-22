import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import { serializeSheet } from './sheetSerializer';
import {
  CORRUPT_STORAGE_KEY, readStorage, readStoredSheet, writeStoredSheet, STORAGE_KEY,
} from './sheetStorage';
import { createSheetSaveCoordinator } from './sheetPersistence';

type StorageStub = Pick<Storage, 'getItem' | 'setItem'>;

function fakeStorage(initial: Record<string, string> = {}, failWrites = false) {
  const values = new Map(Object.entries(initial));
  let writes = 0;
  const storage: StorageStub & { writes: () => number } = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      writes += 1;
      if (failWrites && key === STORAGE_KEY) throw new DOMException('full', 'QuotaExceededError');
      values.set(key, String(value));
    },
    writes: () => writes,
  };
  return { storage, values, writes };
}

function withStorage(stub: StorageStub, run: () => void) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: stub });
  try {
    run();
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
}

describe('sheetStorage', () => {
  test('distinguishes an absent save from valid data', () => {
    const { storage } = fakeStorage();
    withStorage(storage, () => {
      assert.deepEqual(readStorage(), { kind: 'empty', sheet: {} });
    });

    const raw = serializeSheet({ nom_personnage: 'Kaela' });
    withStorage(fakeStorage({ [STORAGE_KEY]: raw }).storage, () => {
      const result = readStorage();
      assert.equal(result.kind, 'ok');
      assert.equal(result.sheet.nom_personnage, 'Kaela');
      assert.equal(result.raw, raw);
    });
  });

  test('preserves corrupt raw data before a later save can overwrite it', () => {
    const corrupt = '{not json';
    const { storage, values } = fakeStorage({ [STORAGE_KEY]: corrupt });
    withStorage(storage, () => {
      assert.deepEqual(readStorage(), {
        kind: 'corrupt', sheet: {}, raw: corrupt, preserved: true,
      });
      assert.equal(readStoredSheet().nom_personnage, undefined);
      assert.equal(values.get(CORRUPT_STORAGE_KEY), corrupt);
      assert.equal(writeStoredSheet({ nom_personnage: 'Nouvelle' }), true);
      assert.equal(values.get(STORAGE_KEY), serializeSheet({ nom_personnage: 'Nouvelle' }));
      assert.equal(values.get(CORRUPT_STORAGE_KEY), corrupt);
    });
  });

  test('does not replace an existing quarantine with a later corrupt payload', () => {
    const first = '{first';
    const second = '{second';
    const { storage, values } = fakeStorage({
      [STORAGE_KEY]: second,
      [CORRUPT_STORAGE_KEY]: first,
    });
    withStorage(storage, () => {
      assert.equal(readStorage().kind, 'corrupt');
      assert.equal(values.get(CORRUPT_STORAGE_KEY), first);
    });
  });

  test('fails writes when setItem throws and succeeds once storage recovers', () => {
    let fail = true;
    const values = new Map<string, string>();
    const storage: StorageStub = {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => {
        if (fail) throw new DOMException('full', 'QuotaExceededError');
        values.set(key, String(value));
      },
    };
    withStorage(storage, () => {
      assert.equal(writeStoredSheet({ nom_personnage: 'Kaela' }), false);
      assert.equal(values.has(STORAGE_KEY), false);
      fail = false;
      assert.equal(writeStoredSheet({ nom_personnage: 'Kaela' }), true);
      assert.equal(values.get(STORAGE_KEY), serializeSheet({ nom_personnage: 'Kaela' }));
    });
  });

  test('reports unavailable storage without throwing', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() { throw new Error('denied'); },
    });
    try {
      assert.deepEqual(readStorage(), { kind: 'empty', sheet: {} });
      assert.equal(writeStoredSheet({}), false);
    } finally {
      if (original) Object.defineProperty(globalThis, 'localStorage', original);
      else Reflect.deleteProperty(globalThis, 'localStorage');
    }
  });
});

describe('sheetPersistence', () => {
  test('keeps a failed save dirty and retries the same data until it succeeds', () => {
    const first = { nom_personnage: 'Kaela' };
    const second = { nom_personnage: 'Kaela', niveau: '6' };
    const writes: Record<string, unknown>[] = [];
    let allowWrites = false;
    const coordinator = createSheetSaveCoordinator({
      initial: first,
      write: (data) => {
        writes.push(data);
        return allowWrites;
      },
    });

    assert.equal(coordinator.stored, first);
    coordinator.update(second);
    assert.equal(coordinator.flush(), 'failed');
    assert.equal(coordinator.failed, true);
    assert.equal(coordinator.stored, first);

    // A failed flush must remain retryable even without another edit.
    assert.equal(coordinator.flush(), 'failed');
    assert.deepEqual(writes, [second, second]);

    allowWrites = true;
    assert.equal(coordinator.flush(), 'saved');
    assert.equal(coordinator.stored, second);
    assert.equal(coordinator.failed, false);
    assert.equal(coordinator.flush(), 'idle');
  });

  test('retries with the latest data after successive failed writes', () => {
    const writes: Record<string, unknown>[] = [];
    const coordinator = createSheetSaveCoordinator({
      initial: {},
      write: (data) => { writes.push(data); return false; },
    });
    coordinator.update({ nom_personnage: 'Avant' });
    coordinator.flush();
    coordinator.update({ nom_personnage: 'Après' });
    coordinator.flush();

    assert.deepEqual(writes, [{ nom_personnage: 'Avant' }, { nom_personnage: 'Après' }]);
    assert.deepEqual(coordinator.stored, {});
  });

  test('adopts data already saved by another tab', () => {
    const coordinator = createSheetSaveCoordinator({ initial: {}, write: () => false });
    coordinator.update({ nom_personnage: 'Local' });
    coordinator.flush();
    coordinator.adopt({ nom_personnage: 'Autre onglet' });

    assert.deepEqual(coordinator.stored, { nom_personnage: 'Autre onglet' });
    assert.equal(coordinator.failed, false);
    assert.equal(coordinator.flush(), 'idle');
  });
});
