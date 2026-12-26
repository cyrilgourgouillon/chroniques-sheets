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

  test('what was undone can be done again, until the sheet changes', () => {
    const { result } = setup(entry('Kaela'));
    const names = () => [result.current.actionHistory, result.current.undoneActions].map((actions) => actions.map(({ changes }) => changes[0].field));
    act(() => result.current.update('nom_personnage', 'Mira'));
    act(() => result.current.update('niveau', '6'));
    act(() => result.current.rollback(result.current.actionHistory.at(-1)!.id));
    assert.deepEqual([result.current.data, names()], [{ nom_personnage: 'Kaela' }, [[], ['niveau', 'nom_personnage']]]);
    act(() => result.current.redo(result.current.undoneActions.at(-1)!.id));
    assert.deepEqual([result.current.data, names()], [{ nom_personnage: 'Mira' }, [['nom_personnage'], ['niveau']]]);
    act(() => result.current.redo(result.current.undoneActions[0].id));
    assert.deepEqual([result.current.data, names()], [{ nom_personnage: 'Mira', niveau: '6' }, [['niveau', 'nom_personnage'], []]]);
    // Another change leads somewhere else.
    act(() => result.current.rollback(result.current.actionHistory[0].id));
    act(() => result.current.update('classe', 'Barde'));
    assert.deepEqual(names(), [['classe', 'nom_personnage'], []]);
  });

  test('a text that is written with pauses is one action, until it has grown for long', () => {
    const { setTimeout: usual, clearTimeout: usualClear } = window;
    const { now } = Date;
    let clock = 1000;
    let waiting: { id: number; at: number; run: () => void }[] = [];
    const wait = (ms: number) => {
      clock += ms;
      const due = waiting.filter(({ at }) => at <= clock);
      waiting = waiting.filter(({ at }) => at > clock);
      act(() => due.forEach(({ run }) => run()));
    };
    let next = 0;
    Object.assign(window, {
      setTimeout: (run: () => void, ms = 0) => { next += 1; waiting.push({ id: next, at: clock + ms, run }); return next; },
      clearTimeout: (id?: number) => { waiting = waiting.filter((timer) => timer.id !== id); },
    });
    Date.now = () => clock;
    try {
      const { result } = setup(entry('Kaela'));
      const write = (text: string) => act(() => result.current.update('notes', text, { textArea: true }));
      const told = () => result.current.actionHistory.map(({ changes: [{ before, after }] }) => [before, after]);
      write('On arrive');
      wait(12_000);
      write('On arrive à Valombre');
      wait(25_000);
      write('On arrive à Valombre sous la pluie');
      assert.deepEqual(told(), [[undefined, 'On arrive à Valombre sous la pluie']]);
      // Something else happens: what is written afterwards is another action.
      act(() => result.current.update('px', '300'));
      write('On arrive à Valombre sous la pluie. Raté.');
      assert.equal(told().length, 3);
      // So it is after a long pause, or once it has gone on for two minutes.
      wait(31_000);
      write('Un');
      for (const text of ['Un deux', 'Un deux trois', 'Un deux trois quatre', 'Un deux trois quatre cinq']) {
        wait(29_000);
        write(text);
      }
      assert.equal(told().length, 4);
      wait(29_000);
      write('Un deux trois quatre cinq six');
      assert.deepEqual(told().slice(0, 2), [['Un deux trois quatre cinq', 'Un deux trois quatre cinq six'], ['On arrive à Valombre sous la pluie. Raté.', 'Un deux trois quatre cinq']]);
      // A box that is ticked by mistake leaves nothing behind.
      act(() => result.current.update('inspiration', 'true'));
      act(() => result.current.update('inspiration', 'false'));
      wait(500);
      act(() => result.current.update('bouclier', 'true'));
      assert.deepEqual(result.current.actionHistory.slice(0, 2).map(({ changes }) => changes[0].field), ['bouclier', 'notes']);
      act(() => result.current.update('bouclier', 'false'));
      assert.deepEqual(result.current.actionHistory[0].changes[0].field, 'notes');
    } finally {
      Object.assign(window, { setTimeout: usual, clearTimeout: usualClear });
      Date.now = now;
    }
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
