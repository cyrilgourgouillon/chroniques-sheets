import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  actionSection,
  coinChange,
  commandSuggestions,
  isPositiveAmount,
  matchAddKeyword,
  parseCommand,
  quickActionKey,
  recognizedValueLength,
  resolveCommand,
  splitTrailingAmount,
  syntaxKeyword,
  wantsSearchHelp,
  type CoinAction,
  type QuickAction,
} from './searchCommands';
import { LIST_TARGETS } from './listTargets';
import { buildSearchIndex } from './searchIndex';

const ALL_SECTIONS = new Set([
  'combat', 'caracteristiques', 'armes', 'capacites', 'emplacements_sorts', 'sorts', 'pieces', 'equipement', 'maitrises', 'quetes', 'notes',
]);
const resolve = (query: string, data = {}, visible: ReadonlySet<string> = ALL_SECTIONS) => (
  resolveCommand(parseCommand(query), data, visible)
);
const coin = (overrides: Partial<CoinAction> = {}): CoinAction => ({
  type: 'coin', direction: 'add', names: [], amount: 1, coin: 'po', title: '', detail: '', ...overrides,
});

describe('searchCommands coverage', () => {
  test('opens help until a complete command prefix is typed', () => {
    assert.equal(wantsSearchHelp(''), true);
    assert.equal(wantsSearchHelp('>x:'), true);
    assert.equal(wantsSearchHelp('>t'), true);
    assert.equal(wantsSearchHelp('>t:'), false);
    assert.equal(wantsSearchHelp('dragon'), false);
  });

  test('matches the longest add keyword and keeps the remainder', () => {
    const magic = matchAddKeyword('objet magique anneau');
    assert.equal(magic?.target, LIST_TARGETS.liens_magiques);
    assert.equal(magic?.label, 'objet magique');
    assert.equal(magic?.remainder, ' anneau');
    assert.equal(matchAddKeyword('inconnu')?.valueOf(), undefined);
  });

  test('validates amounts and splits a trailing integer', () => {
    assert.equal(isPositiveAmount(1), true);
    assert.equal(isPositiveAmount(0), false);
    assert.equal(isPositiveAmount(1.5), false);
    assert.deepEqual(splitTrailingAmount('Potion 3'), { name: 'Potion', amount: 3 });
    assert.deepEqual(splitTrailingAmount('Potion'), { name: 'Potion', amount: 1 });
  });

  test('reports invalid dice expressions without rolling them', () => {
    assert.match(resolve('>t:100d6').error, /20 dés maximum/);
    assert.match(resolve('>t:0d6').error, /invalide/);
    assert.equal(resolve('>t:').action, null);
    assert.deepEqual(resolve('>t:2d6+3').action?.type, 'expression');
  });

  test('resolves the legacy singular skill alias and saving throws', () => {
    assert.equal(resolve('>t:acrobatie').action?.type, 'skill');
    assert.equal(resolve('>t:dextérité').action?.type, 'save');
    assert.equal(resolve('>t:inconnu').action, null);
  });

  test('adds a default coin and refuses unknown add targets', () => {
    const added = resolve('>a:pièces');
    assert.equal(added.action?.type, 'coin');
    if (added.action?.type === 'coin') {
      assert.equal(added.action.amount, 1);
      assert.equal(added.action.coin, 'po');
    }
    assert.equal(resolve('>a:inconnu').action, null);
  });

  test('computes coin changes safely', () => {
    assert.deepEqual(coinChange({ po: '7' }, coin({ direction: 'remove', amount: 15 })), { value: '0', changed: 7 });
    assert.deepEqual(coinChange({}, coin({ amount: 15 })), { value: '15', changed: 15 });
    assert.equal(coinChange({ po: String(Number.MAX_SAFE_INTEGER) }, coin({ amount: 2 })), null);
  });

  test('maps actions back to their section', () => {
    const goto = resolve('>g:sorts').action as QuickAction;
    assert.equal(actionSection(goto), 'sorts');
    assert.equal(actionSection(resolve('>t:2d6').action as QuickAction), null);
    assert.equal(actionSection(coin()), 'pieces');
    assert.equal(actionSection({
      type: 'inventory-add', row: 0, itemName: 'Potion', amount: 1, quantity: 0, title: '', detail: '',
    }), 'equipement');
    assert.equal(actionSection({
      type: 'tool', tool: 'dice', names: [], title: '', detail: '',
    }), null);
  });

  test('builds stable keys for every action type', () => {
    assert.equal(quickActionKey(resolve('>t:2d6').action as QuickAction), 'expression-2d6');
    assert.equal(quickActionKey(coin()), 'coin-add-po');
    assert.equal(quickActionKey({
      type: 'inventory', row: 2, itemName: 'Potion', amount: 1, quantity: 3, title: '', detail: '',
    }), 'inventory-2');
    assert.equal(quickActionKey({
      type: 'inventory-add', row: 1, itemName: 'Potion', amount: 1, quantity: 3, title: '', detail: '',
    }), 'inventory-add-1');
    assert.equal(quickActionKey({
      type: 'tool', tool: 'dice', names: [], title: '', detail: '',
    }), 'tool-dice');
    assert.equal(quickActionKey({
      type: 'rest', rest: 'court', names: [], title: '', detail: '',
    }), 'rest-court');
    assert.equal(quickActionKey(resolve('>g:sorts').action as QuickAction), 'goto-sorts');
    assert.equal(quickActionKey({
      type: 'skill', skill: { key: 'acrobaties', label: 'Acrobaties' }, title: '', detail: '',
    } as QuickAction), 'skill-acrobaties');
    assert.equal(quickActionKey({
      type: 'save', ability: { key: 'force', label: 'Force' }, title: '', detail: '',
    } as QuickAction), 'save-force');
    const add = resolve('>a:sort').action as QuickAction;
    assert.match(quickActionKey(add), /^add-sorts/);
  });

  test('suggests every action family', () => {
    const rolls = commandSuggestions(parseCommand('>t:'), {}, ALL_SECTIONS);
    assert.equal(rolls.length, 8);
    assert.deepEqual(commandSuggestions(parseCommand('>t:2d6+3'), {}, ALL_SECTIONS).map(({ type }) => type), ['expression']);

    const additions = commandSuggestions(parseCommand('>a:'), {}, ALL_SECTIONS);
    assert.equal(additions.length, 7);
    assert.ok(additions.some((action) => action.type === 'add' && action.listKey === 'sorts'));
    assert.ok(additions.some((action) => action.type === 'coin'));

    const data = { inventaire_lignes: '1', inventaire1_nom: 'Torche', inventaire1_quantite: '3' };
    const removals = commandSuggestions(parseCommand('>r:'), data, ALL_SECTIONS);
    assert.ok(removals.some((action) => action.type === 'inventory'));
    assert.ok(removals.some((action) => action.type === 'coin'));

    const gotos = commandSuggestions(parseCommand('>g:'), {}, new Set(['sorts']));
    assert.deepEqual(gotos.map((action) => action.type === 'goto' && action.section), ['sorts']);
  });

  test('colours only recognized syntax and values', () => {
    assert.equal(syntaxKeyword('t', '2d6'), null);
    assert.equal(syntaxKeyword('a', 'pièces 2 po')?.target.section, 'pieces');
    assert.equal(syntaxKeyword('a', 'pièces beaucoup'), null);
    assert.equal(syntaxKeyword('r', 'équipement torche')?.target, LIST_TARGETS.inventaire);
  });

  test('measures recognized values in syntax previews', () => {
    const entries = buildSearchIndex({ sort1_nom: 'Boule de feu', inventaire1_nom: 'Potion de soin' });
    const spell = syntaxKeyword('a', 'sort Boule de feu');
    assert.equal(spell && recognizedValueLength(spell, entries), 'Boule de feu'.length);

    const coinKeyword = syntaxKeyword('a', 'pièces 3 po');
    assert.equal(coinKeyword && recognizedValueLength(coinKeyword, entries), '3 po'.length);
    assert.equal(syntaxKeyword('a', 'pièces beaucoup'), null);

    const partial = syntaxKeyword('a', 'sort feu');
    assert.equal(partial && recognizedValueLength(partial, entries), 'feu'.length);
    assert.equal(recognizedValueLength(syntaxKeyword('a', 'sort')!, entries), 0);
  });
});
