import assert from 'node:assert/strict';
import test, {
  afterEach, beforeEach, describe, mock,
} from 'node:test';
import { installDom } from '@/test/dom';

const window = installDom();
const { act, cleanup, renderHook } = await import('@testing-library/react');

const handle = {
  name: 'fiche.json',
  queryPermission: async () => 'granted',
  requestPermission: async () => 'granted',
  getFile: async () => ({ lastModified: 1, text: async () => '{"nom_personnage":"Fichier"}' }),
  createWritable: async () => ({
    write: async () => {}, close: async () => {}, abort: async () => {},
  }),
};

function fakeApi(overrides = {}) {
  let text = '{"nom_personnage":"Fichier"}';
  let modified = 1;
  const writes: string[] = [];
  const store = new Map<string, unknown>();
  const api = {
    canLinkFile: true,
    pickSheetFile: async () => handle,
    hasWritePermission: async () => true,
    readFile: async () => ({ text, modifiedAt: modified }),
    writeFile: async (_handle: unknown, contents: string) => { writes.push(contents); },
    storeHandle: async (value: unknown) => { store.set('handle', value); return value; },
    readStoredHandle: async () => store.get('handle') ?? undefined,
    forgetHandle: async () => { store.delete('handle'); return undefined; },
    ...overrides,
  };
  return {
    api,
    store,
    writes,
    handle,
    setText: (next: string) => { text = next; modified += 1; },
  };
}

const { useLinkedFile } = await import('./useLinkedFile');
const toApi = (value: unknown) => value as never;
const notify = () => {};
const settle = () => act(async () => { await new Promise((resolve) => { setTimeout(resolve, 20); }); });

afterEach(() => cleanup());

describe('useLinkedFile', () => {
  test('starts unlinked and links a file by loading it', async () => {
    const loaded: Record<string, unknown>[] = [];
    const fake = fakeApi();
    const { result } = renderHook(() => useLinkedFile({
      data: {}, onLoad: (sheet) => loaded.push(sheet), notify, api: toApi(fake.api),
    }));
    assert.equal(result.current.status, 'none');
    assert.equal(result.current.available, true);

    await act(async () => { await result.current.link(); });
    assert.equal(result.current.status, 'linked');
    assert.equal(result.current.fileName, 'fiche.json');
    assert.equal(loaded[0].nom_personnage, 'Fichier');
    assert.equal(fake.store.get('handle'), fake.handle);
  });

  test('shows what an older file holds, and only writes it again once the sheet changes', async () => {
    const fake = fakeApi();
    fake.setText(JSON.stringify({ metadata: { version: '5.2.0' }, character: { identity: { characterName: 'Kresk' } }, weapons: [{ nom: 'Dague', combat: 'false' }] }));
    let sheet: Record<string, unknown> = {};
    const { result, rerender } = renderHook(() => useLinkedFile({
      data: sheet, onLoad: (loaded) => { sheet = loaded; }, notify, api: toApi(fake.api),
    }));
    await act(async () => { await result.current.link(); });
    assert.deepEqual([sheet.arme1_nom, sheet.arme1_combat], ['Dague', undefined]);
    // The copy that the browser keeps is the same sheet, not the same object.
    sheet = { ...sheet };
    rerender();
    await act(async () => { await new Promise((resolve) => { setTimeout(resolve, 380); }); });
    assert.deepEqual([fake.writes.length, result.current.conflict], [0, null]);
    sheet = { ...sheet, niveau: '4' };
    rerender();
    await act(async () => { await new Promise((resolve) => { setTimeout(resolve, 380); }); });
    assert.equal(fake.writes.length, 1);
    assert.equal(JSON.parse(fake.writes[0]).weapons[0].combat, undefined);
  });

  test('reconnects a remembered file on mount', async () => {
    const fake = fakeApi();
    fake.store.set('handle', fake.handle);
    const { result } = renderHook(() => useLinkedFile({
      data: {}, onLoad: () => {}, notify, api: toApi(fake.api),
    }));
    await settle();
    assert.equal(result.current.status, 'linked');
  });

  test('reports a reconnect when permission is missing', async () => {
    const fake = fakeApi({
      hasWritePermission: async () => false,
    });
    fake.store.set('handle', fake.handle);
    const { result } = renderHook(() => useLinkedFile({
      data: {}, onLoad: () => {}, notify, api: toApi(fake.api),
    }));
    await settle();
    assert.equal(result.current.status, 'reconnect');

    const granted = fakeApi();
    granted.store.set('handle', granted.handle);
    const second = renderHook(() => useLinkedFile({
      data: {}, onLoad: () => {}, notify, api: toApi(granted.api),
    }));
    await settle();
    await act(async () => { await second.result.current.reconnect(); });
    assert.equal(second.result.current.status, 'linked');
  });

  test('keeps browser edits on connect when chosen in the native dialog', async () => {
    const fake = fakeApi();
    const local = { nom_personnage: 'Navigateur' };
    const { result } = renderHook(() => useLinkedFile({
      data: local, onLoad: () => {}, notify, api: toApi(fake.api),
    }));
    const confirm = mock.method(window, 'confirm', () => true);
    await act(async () => { await result.current.link(); });
    confirm.mock.restore();

    assert.equal(result.current.status, 'linked');
    await act(async () => { await new Promise((resolve) => { setTimeout(resolve, 350); }); });
    assert.equal(fake.writes.length > 0, true);
    assert.match(fake.writes.at(-1) ?? '', /Navigateur/);
  });

  test('links without asking when only the comfort settings of an older sheet were touched', async () => {
    const loaded: Record<string, unknown>[] = [];
    const { result } = renderHook(() => useLinkedFile({
      data: {
        theme: 'wizard', dice_throw_power: '140', dice_spin_power: '65', dice_size: '150',
      },
      onLoad: (sheet) => loaded.push(sheet),
      notify,
      api: toApi(fakeApi().api),
    }));
    const confirm = mock.method(window, 'confirm', () => true);
    await act(async () => { await result.current.link(); });
    assert.equal(confirm.mock.callCount(), 0);
    confirm.mock.restore();
    assert.equal(loaded.at(-1)?.nom_personnage, 'Fichier');
  });

  test('reports a conflict and keeps local data when both sides changed', async () => {
    const fake = fakeApi();
    fake.store.set('handle', fake.handle);
    const local = { nom_personnage: 'Navigateur' };
    const { result, rerender } = renderHook(
      ({ data }) => useLinkedFile({
        data, onLoad: () => {}, notify, api: toApi(fake.api),
      }),
      { initialProps: { data: {} as Record<string, unknown> } },
    );
    await settle();
    assert.equal(result.current.status, 'linked');

    fake.setText('{"nom_personnage":"Fichier modifié"}');
    rerender({ data: local });
    await act(async () => { await new Promise((resolve) => { setTimeout(resolve, 350); }); });

    assert.equal(result.current.conflict?.fileName, 'fiche.json');
    assert.match(result.current.conflict?.file.text ?? '', /Fichier modifié/);
    assert.equal(result.current.status, 'linked');

    await act(async () => { await result.current.keepLocal(); });
    assert.equal(result.current.conflict, null);
    assert.match(fake.writes.at(-1) ?? '', /Navigateur/);
  });

  test('loads the external version when the user resolves a conflict with the file', async () => {
    const fake = fakeApi();
    fake.store.set('handle', fake.handle);
    const loaded: Record<string, unknown>[] = [];
    const { result, rerender } = renderHook(
      ({ data }) => useLinkedFile({
        data, onLoad: (sheet) => loaded.push(sheet), notify, api: toApi(fake.api),
      }),
      { initialProps: { data: {} as Record<string, unknown> } },
    );
    await settle();
    fake.setText('{"nom_personnage":"Fichier modifié"}');
    rerender({ data: { nom_personnage: 'Navigateur' } });
    await act(async () => { await new Promise((resolve) => { setTimeout(resolve, 350); }); });
    assert.ok(result.current.conflict);

    await act(async () => { await result.current.loadExternal(); });
    assert.equal(result.current.conflict, null);
    assert.equal(loaded.at(-1)?.nom_personnage, 'Fichier modifié');
  });

  test('restores a remembered link without overwriting a divergent browser sheet', async () => {
    const fake = fakeApi();
    fake.store.set('handle', fake.handle);
    const loaded: unknown[] = [];
    const { result } = renderHook(() => useLinkedFile({
      data: {}, onLoad: (sheet) => loaded.push(sheet), notify, characterId: 'test', api: toApi(fake.api),
    }));
    await settle();
    assert.equal(result.current.status, 'linked');
    assert.equal(result.current.conflict?.fileName, 'fiche.json');
    assert.deepEqual(loaded, []);
  });

  test('refuses to link the same physical file to another character', async () => {
    const picked = { ...handle, isSameEntry: async (other: unknown) => other === handle };
    const fake = fakeApi({
      pickSheetFile: async () => picked,
      readStoredHandle: async (scope?: string) => (scope === 'other' ? handle : undefined),
    });
    const notices: string[] = [];
    const { result } = renderHook(() => useLinkedFile({
      data: {},
      onLoad: () => {},
      notify: (message) => notices.push(message),
      characterId: 'active',
      otherScopes: () => ['other'],
      api: toApi(fake.api),
    }));
    await act(async () => { await result.current.link(); });
    assert.equal(result.current.status, 'none');
    assert.match(notices.at(-1) ?? '', /déjà lié/);
    assert.equal(fake.store.size, 0);
  });

  test('unlinks and forgets the handle', async () => {
    const fake = fakeApi();
    fake.store.set('handle', fake.handle);
    const { result } = renderHook(() => useLinkedFile({
      data: {}, onLoad: () => {}, notify, api: toApi(fake.api),
    }));
    await settle();
    await act(async () => { await result.current.unlink(); });
    assert.equal(result.current.status, 'none');
    assert.equal(fake.store.has('handle'), false);
  });
});
