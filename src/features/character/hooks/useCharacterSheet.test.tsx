import assert from 'node:assert/strict';
import test, { afterEach, describe } from 'node:test';
import { installDom } from '@/test/dom';

const window = installDom();
const { act, cleanup, renderHook } = await import('@testing-library/react');
const { useCharacterSheet } = await import('./useCharacterSheet');
const { CollectionConflict } = await import('@/shared/sheet/model');
type Options = Parameters<typeof useCharacterSheet>[0];
type Entry = NonNullable<Options['entry']>;
const entry = (name: string, id = 'first'): Entry => ({
  id, createdAt: '2026-12-05T00:00:00Z', updatedAt: '2026-12-05T00:00:00Z', data: { nom_personnage: name },
});
const setup = (initial: Entry, options: Partial<Options> = {}) => renderHook(
  ({ value }: { value: Entry | null }) => useCharacterSheet({
    entry: value,
    save: async (base, data) => ({ ...base, data }),
    editing: () => true,
    onMissing: () => {},
    ...options,
  }),
  { initialProps: { value: initial as Entry | null } },
);

afterEach(() => cleanup());

describe('useCharacterSheet', () => {
  test('restores a sheet and flushes its original ID before switching', async () => {
    const writes: Entry[] = [];
    const first = setup(entry('Kaela'), {
      save: async (base, data) => {
        const saved = { ...base, data };
        writes.push(saved);
        return saved;
      },
    });
    assert.equal(first.result.current.data.nom_personnage, 'Kaela');
    act(() => first.result.current.update('nom_personnage', 'Kaela avant de changer'));
    await act(async () => { assert.equal(await first.result.current.flush(), true); });
    first.unmount();
    const second = setup(entry('Mira', 'second'));
    assert.equal(second.result.current.data.nom_personnage, 'Mira');
    assert.deepEqual(writes.map(({ id, data }) => [id, data.nom_personnage]), [['first', 'Kaela avant de changer']]);
  });

  test('keeps edits dirty after a failed write and retries without further changes', async () => {
    let fail = true;
    const { result } = setup(entry('Kaela'), {
      save: async (base, data) => {
        if (fail) throw new window.DOMException('full', 'QuotaExceededError');
        return { ...base, data };
      },
    });
    act(() => result.current.update('nom_personnage', 'Mira'));
    await act(async () => { assert.equal(await result.current.flush(), false); });
    assert.equal(result.current.saveState, 'failed');
    assert.equal(result.current.getDraft().nom_personnage, 'Mira');
    assert.equal(result.current.getBase()!.data.nom_personnage, 'Kaela');
    fail = false;
    await act(async () => { assert.equal(await result.current.flush(), true); });
    assert.equal(result.current.saveState, 'saved');
    assert.equal(result.current.getBase()!.data.nom_personnage, 'Mira');
  });

  test('replaces the whole sheet and rolls back history', () => {
    const { result } = setup(entry('Kaela'));
    act(() => result.current.update('nom_personnage', 'Mira'));
    act(() => result.current.update('niveau', '6'));
    assert.equal(result.current.actionHistory.length, 2);
    act(() => result.current.rollback(result.current.actionHistory.at(-1)!.id));
    assert.equal(result.current.data.nom_personnage, 'Kaela');
    assert.equal(result.current.actionHistory.length, 0);
    act(() => result.current.replace({ nom_personnage: 'Importée' }));
    assert.deepEqual(result.current.data, { nom_personnage: 'Importée' });
  });

  test('follows a saved sheet when clean and keeps a draft after an external deletion', async () => {
    let missing = 0;
    const { result, rerender } = setup(entry('Kaela'), {
      onMissing: () => { missing += 1; },
      save: async () => { throw new CollectionConflict(); },
    });
    rerender({ value: entry('Autre onglet') });
    assert.equal(result.current.data.nom_personnage, 'Autre onglet');
    act(() => result.current.update('nom_personnage', 'Brouillon'));
    rerender({ value: null });
    assert.equal(result.current.saveState, 'conflict');
    assert.equal(result.current.getDraft().nom_personnage, 'Brouillon');
    await act(async () => { assert.equal(await result.current.flush(), false); });
    assert.equal(missing, 0);
    act(() => result.current.discardDraft());
    assert.equal(missing, 1);
  });
});
