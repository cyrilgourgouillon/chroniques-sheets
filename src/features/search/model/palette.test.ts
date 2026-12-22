import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import { SECTIONS } from '@/shared/sheet/sections';
import type { SheetData } from '@/shared/sheet/types';
import { paletteHome, paletteResults } from './palette';
import type { PaletteContext } from './paletteCommands';
import type { PaletteEntry } from './paletteTypes';

const SHEET: SheetData = {
  niveau: '5',
  force: '16',
  save_force: 'true',
  athletisme: 'true',
  points_vie_actuel: '20',
  points_vie_max: '42',
  points_vie_temp: '5',
  armes_lignes: '1',
  arme1_nom: 'Épée longue',
  arme1_degats_de: '1d8',
  arme1_caracteristique: 'force',
  arme1_maitrise: 'true',
  sorts_lignes: '2',
  sort1_nom: 'Bouclier',
  sort1_niveau: '1',
  sort1_combat: 'false',
  sort1_notes: 'Une barrière de force invisible apparaît.',
  sort2_nom: 'Boule de feu',
  sort2_niveau: '3',
  sort2_jets: ['8d6'],
  capacites_lignes: '1',
  capacite1: 'Second souffle',
  inventaire_lignes: '2',
  inventaire1_nom: 'Potion de soins',
  inventaire1_quantite: '3',
  inventaire2_nom: 'Corde',
  inventaire2_quantite: '1',
  po: '7',
};
const VISIBLE = new Set<string>(SECTIONS.map(({ id }) => id));

const context = (overrides: Partial<PaletteContext> = {}): PaletteContext => ({
  data: SHEET, visible: VISIBLE, combatView: false, lastChange: null, characters: [], themes: [{ value: 'wizard', labelKey: 'wizard' }], ...overrides,
});
const search = (query: string, overrides?: Partial<PaletteContext>) => paletteResults(query, context(overrides)).entries;
const summary = ({ title, actions: [first] }: PaletteEntry) => [title, first.label, first.value].filter(Boolean).join(' | ');
/** The sheet after the first action of the first result. */
function run(query: string, data = SHEET) {
  const { effect } = search(query, { data })[0].actions[0];
  assert.ok(effect.type === 'change', effect.type);
  return effect.change(data);
}

describe('names', () => {
  test('a weapon attacks first, and offers everything else it can do', () => {
    const [sword] = search('épée');
    assert.equal(summary(sword), 'Épée longue | Attaquer | +6');
    assert.deepEqual(sword.actions.map(({ id }) => id), ['attack', 'damage', 'both', 'show']);
  });

  test('naming the action brings it forward', () => {
    assert.equal(summary(search('dégâts épée')[0]), 'Épée longue | Dégâts | 1d8+3');
    assert.equal(search('voir bouclier')[0].actions[0].id, 'show');
    assert.equal(search('utiliser souffle')[0].actions[0].id, 'use');
  });

  test('advantage applies to what is found', () => {
    const [skill] = search('athlé av');
    assert.equal(summary(skill), 'Athlétisme | Avantage | +6');
    const { effect } = skill.actions[0];
    assert.equal(effect.type === 'roll' && effect.request.mode, 'avantage');
    assert.deepEqual(skill.actions.map(({ id }) => id), ['avantage', 'normal', 'desavantage', 'show']);
  });

  test('an ability offers its check and its save as two results', () => {
    assert.deepEqual(search('force').slice(0, 2).map(summary), ['Force · test | Lancer | +3', 'Force · sauvegarde | Lancer | +6']);
    assert.equal(search('save strength')[0].key, 'save-force');
  });

  test('spells left out of the combat summary are found, with their dice or the lowest slot left', () => {
    assert.equal(summary(search('boule')[0]), 'Boule de feu | Lancer | 8d6');
    const strong = { ...SHEET, sort2_jets: ['8d6+{{for}}', '1d6+{{vit}}'] };
    assert.deepEqual(search('boule', { data: strong })[0].actions.filter(({ id }) => id.startsWith('roll')).map(({ value }) => value), ['8d6+3']);
    assert.equal(summary(search('boucl')[0]), 'Bouclier | Emplacement niv. 1 | 4 / 4');
    const full = { ...SHEET, emplacements_sorts_niveau_1: '0' };
    assert.equal(search('boucl', { data: full })[0].actions[0].value, '3 / 3');
  });

  test('a description is searched last, and quoted', () => {
    const [found] = search('barrière');
    assert.equal(found.title, 'Bouclier');
    assert.equal(found.detail, 'Une barrière de force invisible apparaît.');
  });

  test('a hidden block has no row to show, but its things still work', () => {
    const visible = new Set(['header']);
    assert.deepEqual(search('épée', { visible })[0].actions.map(({ id }) => id), ['attack', 'damage', 'both']);
    assert.equal(search('sorts', { visible }).some(({ key }) => key === 'section-sorts'), false);
  });

  test('says so when nothing matches', () => {
    assert.match(paletteResults('zzzz', context()).message, /Rien ne correspond/);
    assert.equal(paletteResults('épée', context()).message, '');
  });
});

describe('numbers', () => {
  test('a bare number changes hit points, temporary ones first', () => {
    assert.equal(search('-12')[0].detail, '20 → 13 · temporaires 5 → 0');
    assert.equal(run('-12').points_vie_actuel, '13');
    assert.equal(run('+8 pv').points_vie_actuel, '28');
    assert.equal(run('soin 99').points_vie_actuel, '42');
    assert.equal(run('+9 temp').points_vie_temp, '9');
    assert.deepEqual(search('+4').map(({ key }) => key), ['hp-heal', 'hp-temp', 'coin-po']);
  });

  test('coins and experience', () => {
    assert.equal(run('+10 po').po, '17');
    assert.equal(run('-3 gp').po, '4');
    assert.equal(run('+2 argent').pa, '2');
    assert.equal(run('+300 px').px, '300');
    const [tooMuch] = search('-20 po');
    assert.equal(tooMuch.actions[0].disabled, true);
    assert.equal(tooMuch.detail, 'Il n’y en a que 7');
  });

  test('stock, whatever part of the name is typed', () => {
    assert.equal(run('-1 potion').inventaire1_quantite, '2');
    assert.equal(run('+2 corde').inventaire2_quantite, '3');
    assert.equal(search('-9 potion')[0].actions[0].disabled, true);
    assert.match(paletteResults('-1 dragon', context()).message, /dragon/);
    assert.match(paletteResults('-0 potion', context()).message, /Quantité invalide/);
  });

  test('dice', () => {
    const [dice] = search('2d6+3');
    assert.equal(dice.title, '2d6 + 3');
    assert.match(paletteResults('30d6', context()).message, /20 dés maximum/);
    assert.equal(search('1d8+{{for}}')[0].title, 'd8 + 3');
    assert.match(paletteResults('1d8+{{vit}}', context()).message, /Nom non reconnu/);
  });
});

describe('additions', () => {
  const added = (query: string) => search(query).flatMap(({ actions: [{ effect }] }) => (
    effect.type === 'add' ? [[effect.listKey, effect.title, effect.quantity]] : []));

  test('goes to the list named first', () => {
    assert.deepEqual(added('+ sort Mur de feu'), [['sorts', 'Mur de feu', undefined]]);
    assert.deepEqual(added('ajouter objet magique anneau'), [['liens_magiques', 'anneau', undefined]]);
    assert.deepEqual(added('+ quête'), [['quetes', '', undefined]]);
  });

  test('tops up what is already carried before creating a row', () => {
    const results = search('+ objet potion 2');
    assert.deepEqual(results.map(({ key }) => key), ['stock-0', 'add-inventaire']);
    assert.equal(run('+ potion 2').inventaire1_quantite, '5');
  });

  test('lets the player choose the list otherwise', () => {
    assert.deepEqual(added('+ dague 2').slice(0, 2), [['inventaire', 'dague', 2], ['armes', 'dague 2', undefined]]);
    assert.equal(added('+').length, 6);
  });
});

describe('commands', () => {
  test('answer to several words, in both languages', () => {
    assert.equal(search('repos court')[0].key, 'command-rest-court');
    assert.equal(search('long rest')[0].key, 'command-rest-long');
    assert.equal(search('réglages')[0].key, 'command-settings');
    assert.equal(search('thème magicien')[0].key, 'theme-wizard');
  });

  test('are listed alone after >', () => {
    const results = search('>');
    assert.ok(results.length > 8);
    assert.ok(results.every(({ key }) => key.startsWith('command-')));
    assert.ok(search('> épée').every(({ key }) => !key.startsWith('weapon-')));
  });

  test('fit the current page', () => {
    assert.equal(search('résumé')[0].title, 'Ouvrir le résumé de combat');
    assert.equal(search('fiche', { combatView: true })[0].title, 'Ouvrir la fiche complète');
    assert.equal(search('annuler').some(({ key }) => key === 'command-undo'), false);
    assert.equal(search('annuler', { lastChange: 'PV modifiés' })[0].detail, 'PV modifiés');
    assert.equal(search('Orin', { characters: [{ id: 'a', label: 'Orin', detail: 'Niveau 7' }] })[0].key, 'character-a');
  });
});

describe('home', () => {
  test('starts with what was just done, with today’s numbers', () => {
    const memories = [
      { query: 'épée', entryKey: 'weapon-0', actionId: 'damage' },
      { query: '-12', entryKey: 'hp-damage', actionId: 'apply' },
      { query: 'gone', entryKey: 'weapon-7', actionId: 'attack' },
    ];
    const [recent, suggestions] = paletteHome(context({ data: { ...SHEET, points_vie_actuel: '13', points_vie_temp: '0' } }), memories);
    assert.deepEqual(recent.entries.map(summary), ['Épée longue | Dégâts | 1d8+3', 'Perdre 12 PV | Appliquer']);
    assert.equal(recent.entries[1].detail, '13 → 1');
    assert.equal(suggestions.entries.some(({ key }) => key === 'weapon-0'), false);
  });

  test('suggests the death save to a fallen character first', () => {
    const [suggestions] = paletteHome(context({ data: { ...SHEET, points_vie_actuel: '0' } }), []);
    assert.equal(suggestions.entries[0].key, 'death-save');
  });
});
