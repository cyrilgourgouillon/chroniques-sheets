/**
 * Minimal browser-side File System Access + IndexedDB fakes for linked-file
 * E2E scenarios. The handle state is exposed on `window.__linkedFile`.
 */
export function installLinkedFileFake({
  fileName = 'kaela.json',
  sheet = {},
  stored = false,
} = {}) {
  const state = {
    // Keep the same flat shape the app serializes; minimal v2 envelopes would be
    // parsed as bare field maps and lose their identity.
    text: '',
    modified: 1,
    storedHandle: null,
  };
  const serialize = (data) => JSON.stringify({
    metadata: { name: data.nom_personnage || 'Sans titre', version: '2.0' },
    character: { identity: { name: data.nom || '', characterName: data.nom_personnage || '' } },
    life: { level: data.niveau || '' },
    other: Object.fromEntries(Object.entries(data).filter(([key]) => !['nom_personnage', 'nom', 'niveau'].includes(key))),
  });
  state.text = serialize(sheet);
  window.__linkedFile = state;
  const handle = {
    name: fileName,
    queryPermission: async () => 'granted',
    requestPermission: async () => 'granted',
    getFile: async () => ({
      lastModified: state.modified,
      text: async () => state.text,
    }),
    createWritable: async () => ({
      write: async (contents) => { state.text = String(contents); },
      close: async () => {},
      abort: async () => {},
    }),
  };
  window.showOpenFilePicker = async () => [handle];

  const complete = (transaction) => {
    let callback = null;
    Object.defineProperty(transaction, 'oncomplete', {
      configurable: true,
      get: () => callback,
      set: (fn) => {
        callback = fn;
        if (fn) queueMicrotask(fn);
      },
    });
    transaction.onerror = null;
    transaction.onabort = null;
  };
  const db = {
    objectStoreNames: { contains: () => true },
    createObjectStore: () => ({}),
    transaction: () => {
      const transaction = {
        objectStore: () => ({
          put: (value, key) => {
            if (key === 'linked_file') state.storedHandle = value;
            return { result: value };
          },
          get: (key) => ({ result: key === 'linked_file' ? state.storedHandle : undefined }),
          delete: (key) => {
            if (key === 'linked_file') state.storedHandle = null;
            return { result: undefined };
          },
        }),
        error: null,
      };
      complete(transaction);
      return transaction;
    },
    close: () => {},
  };
  Object.defineProperty(window, 'indexedDB', {
    configurable: true,
    value: {
      open: () => {
        const request = { result: null, error: null };
        queueMicrotask(() => {
          request.result = db;
          request.onsuccess?.();
        });
        return request;
      },
    },
  });
  state.storedHandle = stored ? handle : null;
}
