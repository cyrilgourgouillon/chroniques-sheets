import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import { installDom } from '@/test/dom';

const window = installDom();

type Request = {
  result?: unknown;
  error?: unknown;
  onsuccess?: () => void;
};

function installIndexedDb(initial: Map<string, unknown> = new Map()) {
  const values = new Map(initial);
  const request = (result?: unknown): Request => ({
    result,
    onsuccess: undefined,
  });
  const openRequest: Request = { result: undefined };
  const db = {
    objectStoreNames: { contains: () => true },
    createObjectStore: () => ({}),
    transaction: () => ({
      objectStore: () => ({
        put: (value: unknown, key: string) => {
          values.set(key, value);
          return request(value);
        },
        get: (key: string) => request(values.get(key)),
        delete: (key: string) => {
          values.delete(key);
          return request(undefined);
        },
      }),
      oncomplete: null as (() => void) | null,
      onerror: null,
      onabort: null,
      error: null,
    }),
    close: () => {},
  };
  Object.defineProperty(globalThis, 'indexedDB', {
    configurable: true,
    value: {
      open: () => {
        const transaction = {
          objectStore: () => ({
            put: (value: unknown, key: string) => { values.set(key, value); return request(value); },
            get: (key: string) => request(values.get(key)),
            delete: (key: string) => { values.delete(key); return request(undefined); },
          }),
          oncomplete: null as (() => void) | null,
          onerror: null,
          onabort: null,
          error: null,
        };
        db.transaction = () => transaction;
        queueMicrotask(() => {
          openRequest.result = db;
          openRequest.onsuccess?.();
          queueMicrotask(() => transaction.oncomplete?.());
        });
        return openRequest;
      },
    },
  });
  return values;
}

const {
  forgetHandle, pickSheetFile, readStoredHandle, storeHandle,
} = await import('./linkedFile');

const handle = { name: 'fiche.json' } as FileSystemFileHandle;

describe('linkedFile persistence', () => {
  test('stores, reads and forgets a handle through IndexedDB', async () => {
    const values = installIndexedDb();
    await storeHandle(handle);
    assert.equal(values.get('linked_file'), handle);
    assert.equal(await readStoredHandle(), handle);
    await forgetHandle();
    assert.equal(values.has('linked_file'), false);
  });

  test('opens the sheet picker with json filters and rejects an empty selection', async () => {
    const originalPicker = window.showOpenFilePicker;
    const calls: unknown[] = [];
    window.showOpenFilePicker = async (options: unknown) => { calls.push(options); return [handle]; };
    assert.equal(await pickSheetFile(), handle);
    assert.deepEqual(JSON.parse(JSON.stringify(calls[0])), {
      types: [{ description: 'Fiche JSON', accept: { 'application/json': ['.json'] } }],
    });

    window.showOpenFilePicker = async () => [];
    await assert.rejects(pickSheetFile(), /Aucun fichier sélectionné/);
    window.showOpenFilePicker = originalPicker;
  });
});
