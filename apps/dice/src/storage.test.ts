import assert from 'node:assert/strict';
import test from 'node:test';
import {
  criticalIn, isSameRoll, LONGEST_HISTORY, MOST_FAVORITES, nameFavorite, putBack, readFavorites, readFormula, readHistory, readSettings, toggleFavorite, type Favorite,
} from './storage';

test('settings of an earlier version, or damaged ones, fall back one by one', () => {
  const first = readSettings(null);
  assert.deepEqual(first, {
    theme: 'fighter', velvet: 'emerald', set: 'gems', color: 'own', language: 'fr', size: 100, instant: false, effects: true,
  });
  assert.equal(readSettings(null, true).instant, true);
  assert.equal(readSettings({ instant: false }, true).instant, false);
  assert.deepEqual(readSettings({
    shape: 'hexagon', manual: true, velvet: 'ruby', set: 'gone', color: 'plaid', size: 900, effects: false,
  }), {
    ...first, velvet: 'ruby', size: 200, effects: false,
  });
  // Names that every object has are not choices.
  assert.equal(readSettings({ velvet: 'toString' }).velvet, 'emerald');
  assert.equal(readSettings({ theme: 'druid' }).theme, 'druid');
  // Those that come with dice belong to Sheets.
  assert.equal(readSettings({ theme: 'terminal' }).theme, 'fighter');
});

test('the last formula comes back when it can still be rolled', () => {
  assert.deepEqual(readFormula({ text: '2d6 + 3', mode: 'normal' }), { text: '2d6 + 3', mode: 'normal' });
  assert.deepEqual(readFormula({ text: '2d', mode: 'normal' }), { text: 'd20', mode: 'normal' });
  assert.deepEqual(readFormula({ text: 'd20', mode: 'lucky' }), { text: 'd20', mode: 'normal' });
  assert.deepEqual(readFormula('d20'), { text: 'd20', mode: 'normal' });
});

test('the history keeps what it can read, and never makes up a breakdown', () => {
  const whole = {
    time: 1, text: 'd20', mode: 'normal', total: 20, detail: { dice: [{ sides: 20, value: 20, dropped: false }], modifier: 0 },
  };
  const [kept, bare, damaged, ...others] = readHistory([
    whole, { ...whole, detail: undefined }, { ...whole, detail: { dice: [{ sides: 20 }], modifier: 0 } }, { ...whole, total: 'many' }, { ...whole, text: 'nonsense' }, null, 7,
  ]);
  assert.equal(criticalIn(kept), 'reussite');
  assert.equal(bare.detail, undefined);
  assert.equal(criticalIn(bare), null);
  assert.equal(damaged.detail, undefined);
  assert.deepEqual(others, []);
  assert.deepEqual(readHistory({ length: 3 }), []);
  assert.equal(readHistory(Array.from({ length: 50 }, () => whole)).length, LONGEST_HISTORY);
});

test('a favourite is known by its dice, however they are typed', () => {
  assert.equal(isSameRoll({ text: '1d20+7', mode: 'normal' }, { text: 'd20 + 7', mode: 'normal' }), true);
  assert.equal(isSameRoll({ text: 'd20 + 7', mode: 'avantage' }, { text: 'd20 + 7', mode: 'normal' }), false);
  assert.equal(isSameRoll({ text: '', mode: 'normal' }, { text: '', mode: 'normal' }), false);
});

test('the same star keeps a roll, then lets it go', () => {
  const kept = toggleFavorite([], { text: 'd20 + 7', mode: 'normal' }, 1);
  assert.deepEqual(kept, [{
    id: 1, text: 'd20 + 7', mode: 'normal', label: '',
  }]);
  assert.equal(nameFavorite(kept, 1, 'Épée longue')[0].label, 'Épée longue');
  assert.equal(nameFavorite(kept, 2, 'Épée longue')[0].label, '');
  assert.equal(nameFavorite(kept, 1, 'É'.repeat(90))[0].label.length, 40);
  assert.deepEqual(toggleFavorite(kept, { text: '1d20+7', mode: 'normal' }, 2), []);
  assert.deepEqual(toggleFavorite(kept, { text: 'nonsense', mode: 'normal' }, 2), kept);
  const [sword] = nameFavorite(kept, 1, 'Épée longue');
  const others: Favorite[] = ['8d6', '4d6'].map((text, index) => ({
    id: index + 2, text, mode: 'normal', label: '',
  }));
  assert.deepEqual(putBack(others, { favorite: sword, index: 1 }), [others[0], sword, others[1]]);
  assert.deepEqual(putBack([], { favorite: sword, index: 5 }), [sword]);
  // The same roll was kept again meanwhile: it is not there twice.
  assert.deepEqual(putBack(kept, { favorite: sword, index: 0 }), kept);
  const full: Favorite[] = Array.from({ length: MOST_FAVORITES }, (_, id) => ({
    id, text: `d20 + ${id + 1}`, mode: 'normal', label: '',
  }));
  assert.equal(toggleFavorite(full, { text: '3d8', mode: 'normal' }, 99).length, MOST_FAVORITES);
  assert.deepEqual(putBack(full, { favorite: others[0], index: 0 }), full);
  assert.deepEqual(readFavorites(JSON.parse(JSON.stringify(full))), full);
  assert.deepEqual(readFavorites([{ text: 'd20', mode: 'normal' }, { id: 4, text: 'd20', mode: 'normal' }]), [{
    id: 4, text: 'd20', mode: 'normal', label: '',
  }]);
});
