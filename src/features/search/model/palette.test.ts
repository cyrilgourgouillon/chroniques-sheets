import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import { setLanguage, t } from '@/shared/i18n';
import { readSecretWord } from '@/features/surprises/model/words';
import { D20_COLORS, DICE_SETS } from '@/features/dice/model';
import { DEFAULT_PREFERENCES } from '@/shared/preferences';
import { withCompanion } from '@/shared/sheet/companions';
import { SECTIONS } from '@/shared/sheet/sections';
import type { SheetData } from '@/shared/sheet/types';
import { openThemes } from '@/shared/theme';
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
  data: SHEET, visible: VISIBLE, lastChange: null, characters: [], themes: [{ value: 'wizard', labelKey: 'wizard' }], ...overrides,
});
const search = (query: string, overrides?: Partial<PaletteContext>) => paletteResults(query, context(overrides)).entries;
const summary = ({ title, actions: [first] }: PaletteEntry) => [title, first.label, first.value].filter(Boolean).join(' | ');
/** The sheet after the first action of the first result. */
function run(query: string, data = SHEET) {
  const { effect } = search(query, { data })[0].actions[0];
  assert.ok(effect.type === 'change', effect.type);
  return effect.change(data);
}

describe('inspiration', () => {
  test('a sign gives it or takes it away, and its name does whichever is possible', () => {
    const inspired = { ...SHEET, inspiration: 'true' };
    assert.equal(run('+inspiration').inspiration, 'true');
    assert.equal(run('ajouter l’inspiration').inspiration, 'true');
    assert.equal(run('-inspiration', inspired).inspiration, 'false');
    assert.equal(run('retirer inspiration', inspired).inspiration, 'false');
    assert.equal(run('inspiration').inspiration, 'true');
    assert.equal(run('inspiration', inspired).inspiration, 'false');
  });

  test('what would change nothing says why', () => {
    const [entry, ...others] = search('-inspiration');
    assert.deepEqual([entry.detail, entry.actions[0].disabled, others.length], ['Vous ne l’avez pas', true, 0]);
  });

  test('its first letters still leave room for an item', () => {
    assert.deepEqual(search('+insp').slice(0, 2).map(({ key }) => key), ['command-inspiration', 'add-inventaire']);
  });
});

describe('names', () => {
  test('a weapon attacks first, and offers everything else it can do', () => {
    const [sword] = search('épée');
    assert.equal(summary(sword), 'Épée longue | Attaquer | +6');
    assert.deepEqual(sword.actions.map(({ id }) => id), ['attack', 'damage', 'both', 'show', 'edit']);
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

  test('spells put away are found, with their dice or the lowest slot left', () => {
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
    assert.deepEqual(search('épée', { visible })[0].actions.map(({ id }) => id), ['attack', 'damage', 'both', 'edit']);
    assert.equal(search('magie', { visible }).some(({ key }) => key === 'section-sorts'), false);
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
    assert.equal(tooMuch.detail, 'La bourse ne suffit pas : 7 PO');
  });

  test('coins, with the change', () => {
    const rich = { ...SHEET, po: '3', pp: '2' };
    const [payment] = search('-5 po', { data: rich });
    assert.equal(payment.detail, 'PP 2 → 1 · PO 3 → 8');
    assert.deepEqual([run('-5 po', rich).pp, run('-5 po', rich).po], ['1', '8']);
    assert.deepEqual(search('20 po en pp', { data: { ...SHEET, po: '20' } }).map(({ title }) => title), ['20 PO = 2 PP']);
    assert.deepEqual([run('20 po en pp', { ...SHEET, po: '20' }).po, run('20 po en pp', { ...SHEET, po: '20' }).pp], ['0', '2']);
    // What they are worth can be asked without having them.
    assert.deepEqual(search('15 pa').map(({ title, actions }) => [title, actions[0].disabled]), [['15 PA = 0,15 PP', true], ['15 PA = 1,5 PO', true], ['15 PA = 150 PC', true]]);
  });

  test('the turn, only during a fight', () => {
    assert.equal(search('> nouveau tour')[0]?.key, 'command-fight');
    const fighting = run('suivre le combat');
    assert.equal(fighting.tour, '1');
    assert.equal(run('réaction', fighting).tour_reaction, 'true');
    assert.equal(run('nouveau tour', { ...fighting, tour_action: 'true' }).tour, '2');
    assert.equal('tour_action' in run('nouveau tour', { ...fighting, tour_action: 'true' }), false);
    assert.equal('tour' in run('fin du combat', fighting), false);
    const [attack] = search('épée', { data: fighting })[0].actions;
    assert.ok(attack.effect.type === 'roll' && attack.effect.afterRoll?.(fighting, 12).tour_action === 'true');
    assert.ok(!search('épée')[0].actions.some(({ effect }) => effect.type === 'roll' && effect.afterRoll));
  });

  test('effects and conditions counted in rounds', () => {
    const blessed = run('effet bénédiction 10');
    assert.deepEqual([blessed.effets, blessed.durees], [['Bénédiction'], { 'effect:Bénédiction': 10 }]);
    assert.equal(run('-bénédiction', blessed).effets, undefined);
    assert.deepEqual(run('effet Forme sauvage').effets, ['Forme sauvage']);
    const poisoned = run('+empoisonné 3');
    assert.deepEqual([poisoned.etats, poisoned.durees], [['poisoned'], { poisoned: 3 }]);
    assert.deepEqual(run('+empoisonné 5 tours', poisoned).durees, { poisoned: 5 });
    assert.equal(run('-empoisonné', poisoned).durees, undefined);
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
    assert.equal(search('40d6')[0].title, '40d6');
    assert.match(paletteResults('41d6', context()).message, /40 dés maximum/);
    assert.equal(search('1d8+{{for}}')[0].title, 'd8 + 3');
    assert.match(paletteResults('1d8+{{vit}}', context()).message, /Nom non reconnu/);
  });
});

describe('additions', () => {
  const added = (query: string) => search(query).flatMap(({ actions: [{ effect }] }) => (
    effect.type === 'add' ? [[effect.list, effect.title, effect.quantity]] : []));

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

  test('open the panel of what is named', () => {
    const { effect } = search('modifier corde')[0].actions[0];
    assert.deepEqual(effect, { type: 'edit', target: { kind: 'row', list: 'inventaire', row: 1 } });
    assert.deepEqual(search('armure')[0].actions[0].effect, { type: 'edit', target: { kind: 'defense' } });
  });

  test('are listed alone after >', () => {
    const results = search('>');
    assert.ok(results.length > 8);
    assert.ok(results.every(({ key }) => key.startsWith('command-')));
    assert.ok(search('> épée').every(({ key }) => !key.startsWith('weapon-')));
  });

  test('fit the moment', () => {
    assert.equal(search('annuler').some(({ key }) => key === 'command-undo'), false);
    assert.equal(search('annuler', { lastChange: 'PV modifiés' })[0].detail, 'PV modifiés');
    assert.equal(search('rétablir').some(({ key }) => key === 'command-redo'), false);
    assert.equal(search('rétablir', { lastUndone: 'Dégâts −4' })[0].detail, 'Dégâts −4');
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

describe('the conditions', () => {
  const titles = (query: string, data: SheetData = SHEET) => paletteResults(query, context({ data })).entries.map(({ title }) => title);
  const POISONED = { ...SHEET, etats: ['poisoned'] };

  test('are taken with + and let go with −, by their name or its first letters', () => {
    assert.equal(titles('+empoisonné')[0], '+ Empoisonné');
    assert.equal(titles('+empoi')[0], '+ Empoisonné');
    assert.equal(titles('ajouter à terre')[0], '+ À terre');
    assert.equal(titles('-empoisonné', POISONED)[0], '− Empoisonné');
    assert.equal(titles('retirer empoisonné', POISONED)[0], '− Empoisonné');
    assert.equal(titles('-épuisement')[0], '−1 épuisement');
  });

  test('are listed by +état and −état, which only offer what can change', () => {
    assert.equal(titles('+état').length, 15);
    assert.equal(titles('+état', POISONED).length, 14);
    assert.deepEqual(titles('-état', POISONED), ['− Empoisonné']);
    assert.deepEqual(titles('+état aveuglé'), ['+ Aveuglé']);
    assert.deepEqual(paletteResults('-état', context({ data: SHEET })), { entries: [], message: 'Aucun état à retirer' });
  });

  test('say why nothing would change', () => {
    const [entry] = paletteResults('+empoisonné', context({ data: POISONED })).entries;
    assert.equal(entry.actions[0].disabled, true);
  });

  test('damage tells the saving throw it calls for', () => {
    const [entry] = paletteResults('-26', context({ data: { ...SHEET, points_vie_actuel: '40', concentration: 'Vol' } })).entries;
    assert.match(entry.detail ?? '', /Concentration, DD 13$/);
  });
});

describe('what is counted', () => {
  const RICH = {
    ...SHEET, points_vie_temp: '0', emplacement_sort_2_1: 'true', capacite1_usages_max: '3', capacite1_usages_depenses: '1', inventaire_lignes: '3', inventaire3_nom: 'Feu grégeois', inventaire3_quantite: '20',
  };
  const results = (query: string, data: SheetData = RICH) => paletteResults(query, context({ data })).entries;
  const first = (query: string, data: SheetData = RICH) => results(query, data)[0]?.title;
  const after = (query: string, data: SheetData = RICH) => {
    const { effect } = results(query, data)[0].actions[0];
    assert.equal(effect.type, 'change');
    return effect.type === 'change' ? effect.change(data) : data;
  };

  test('damage can say its type, and be halved or doubled', () => {
    assert.equal(first('-12 feu'), 'Perdre 12 PV (feu)');
    assert.equal(first('-13/2'), 'Perdre 6 PV (moitié de 13)');
    assert.equal(first('-12 de froid x2'), 'Perdre 24 PV (froid, double de 12)');
    assert.equal(after('-12 feu /2').points_vie_actuel, '14');
  });

  test('damage never takes the place of what the bag holds', () => {
    // One flask is more likely than one point of damage.
    assert.deepEqual(results('-1 feu').map(({ title }) => title), ['−1 × Feu grégeois', 'Perdre 1 PV (feu)']);
    assert.equal(first('-2 poison', { ...RICH, inventaire3_nom: 'Poison' }), '−2 × Poison');
    assert.equal(first('-1 corde'), '−1 × Corde');
  });

  test('hit points can be put right, which is neither damage nor healing', () => {
    const held = { ...RICH, concentration: 'Vol', points_vie_temp: '5' };
    const {
      points_vie_actuel: current, points_vie_temp: temporary, concentration_dd: save, concentration,
    } = after('pv 12', held);
    assert.deepEqual([current, temporary, save, concentration], ['12', '5', undefined, 'Vol']);
    assert.equal(after('pv 0', held).concentration, undefined);
  });

  test('slots and uses are taken and given back, no further than what is left', () => {
    assert.equal(first('+1 emplacement 2'), '+1 · Emplacements de niveau 2');
    assert.equal(after('+1 emplacement 2').emplacement_sort_2_1, 'false');
    assert.equal(first('-9 emplacements de niveau 2'), '−2 · Emplacements de niveau 2');
    assert.equal(results('+1 emplacement 1')[0].actions[0].disabled, true);
    assert.deepEqual(results('+emplacement').map(({ title }) => title), ['+1 · Emplacements de niveau 2']);
    assert.equal(after('+1 second souffle').capacite1_usages_depenses, undefined);
    assert.equal(first('-1 souffle'), '−1 · Second souffle');
  });
});

describe('what follows a roll', () => {
  const action = (query: string, overrides: Partial<PaletteContext> = {}) => paletteResults(query, context(overrides)).entries[0]?.actions[0];
  const request = (query: string, overrides?: Partial<PaletteContext>) => {
    const effect = action(query, overrides)?.effect;
    return effect?.type === 'roll' ? effect.request : null;
  };

  test('a difficulty or an armor class goes with a single d20', () => {
    assert.deepEqual(request('athlétisme dd 15')?.target, { kind: 'difficulty', value: 15 });
    assert.deepEqual(request('épée ca 14')?.target, { kind: 'armor', value: 14 });
    assert.equal(paletteResults('2d6 dd 12', context()).message, 'Un DD ou une CA se compare au jet d’un seul d20.');
  });

  test('a series throws the attacks with their damage, and its arrows', () => {
    assert.equal(action('épée x3')?.label, 'Attaquer × 3');
    assert.deepEqual([request('épée x3')?.repeat, request('épée x3')?.damage?.withAttack], [3, true]);
    const archer = { ...SHEET, arme1_munition: 'Corde', inventaire2_quantite: '2' };
    const effect = action('épée x3', { data: archer })?.effect;
    assert.equal(effect?.type === 'roll' && effect.afterRoll?.(archer, 0).inventaire2_quantite, '0');
    assert.equal(paletteResults('20d6 x9', context()).entries.length, 0);
  });

  test('the last roll can be made again', () => {
    assert.equal(paletteResults('encore', context()).entries.length, 0);
    const lastRoll = request('athlétisme dd 15');
    assert.equal(request('encore', { lastRoll }), lastRoll);
  });

  test('a hit die heals once it has landed', () => {
    const data = { ...SHEET, des_vie: '2', des_vie_max: '5' };
    const effect = action('dé de vie', { data })?.effect;
    const { des_vie: left, points_vie_actuel: current } = (effect?.type === 'roll' && effect.afterRoll?.(data, 7)) || {};
    assert.deepEqual([left, current], ['1', '27']);
    assert.equal(action('dé de vie', { data: { ...data, des_vie: '0' } })?.disabled, true);
  });
});

describe('what is written down', () => {
  const change = (query: string, data: SheetData) => {
    const effect = paletteResults(query, context({ data })).entries[0]?.actions[0]?.effect;
    return effect?.type === 'change' ? effect.change(data) : null;
  };

  test('a note joins the others', () => {
    assert.equal(change('note Brok nous a trahis', SHEET)?.notes, '- Brok nous a trahis');
    assert.equal(change('note : et deux', { ...SHEET, notes: 'Un début.\n' })?.notes, 'Un début.\n\n- et deux');
    assert.equal(change('noter trois', { ...SHEET, notes: '- et deux' })?.notes, '- et deux\n- trois');
    assert.notEqual(paletteResults('notes', context()).entries[0]?.key, 'note');
  });

  test('a quest changes status when it is named with it', () => {
    const data = {
      ...SHEET, quetes_lignes: '1', quete1_titre: 'Le luth de Maraline', quete1_statut: 'en_cours',
    };
    assert.equal(change('quête luth terminée', data)?.quete1_statut, 'terminee');
    assert.equal(change('luth abandonnée', data)?.quete1_statut, 'abandonnee');
    assert.equal(paletteResults('luth', context({ data })).entries[0].actions[0].id, 'show');
  });
});

test('a dice set is only named once it was found, even to who types its name', () => {
  const sets = (query: string, foundDice: PaletteContext['foundDice'] = []) => search(query, { foundDice }).filter(({ kind }) => kind === t('diceSet')).map(({ key }) => key);
  try {
    for (const [language, name] of [['fr', 'Œil d’Horus'], ['fr', 'oeil d\'horus'], ['en', 'Eye of Horus'], ['fr', 'Os ancien'], ['en', 'Ancient bone']] as const) {
      setLanguage(language);
      assert.deepEqual(sets(name), []);
      assert.deepEqual(sets(name, ['ember']), []);
      assert.deepEqual(sets(name, ['bone']), ['dice-set-bone']);
      assert.deepEqual([sets(t('randomDice')), sets(t('randomDice'), ['bone'])], [[], ['dice-set-random']]);
    }
  } finally {
    setLanguage('fr');
  }
});

describe('what the sheet and its dice wear', () => {
  const themes = openThemes([]);
  const foundDice = DICE_SETS.map(({ id }) => id);
  const keys = (query: string, overrides: Partial<PaletteContext> = {}) => search(query, { themes, foundDice, ...overrides }).map(({ key }) => key);

  test('its name brings the whole list, however long, in both languages', () => {
    try {
      for (const [language, theme, dice] of [['fr', 'thème', 'jeu de dés'], ['en', 'theme', 'dice set']] as const) {
        setLanguage(language);
        assert.deepEqual(keys(`${theme} `), themes.map(({ value }) => `theme-${value}`));
        assert.deepEqual(keys(`> ${theme}`), themes.map(({ value }) => `theme-${value}`));
        assert.deepEqual(keys(dice), [...foundDice, 'random'].map((id) => `dice-set-${id}`));
      }
    } finally {
      setLanguage('fr');
    }
  });

  test('the commands are listed with the others, and lead to these lists', () => {
    for (const [key, list] of [['command-theme', 'theme-fighter'], ['command-dice-set', 'dice-set-gems']]) {
      const effect = search('>', { themes, foundDice }).find((entry) => entry.key === key)?.actions[0].effect;
      assert.ok(effect?.type === 'complete', key);
      assert.equal(keys(effect.query)[0], list);
    }
    assert.deepEqual([keys('changer de thème')[0], keys('changer de dés')[0]], ['command-theme', 'command-dice-set']);
  });

  test('many dice never hide the commands about dice', () => {
    assert.deepEqual(keys('dés').slice(0, 2).sort(), ['command-dice', 'command-dice-set']);
  });

  test('what is worn says so, and cannot be put on twice', () => {
    const data = { ...SHEET, theme: 'wizard', jeu_de_des: 'random' };
    const worn = (query: string) => search(query, { themes, foundDice, data }).filter(({ isWorn }) => isWorn).map(({ key, actions: [action] }) => [key, action.label, action.disabled]);
    assert.deepEqual(worn('thème'), [['theme-wizard', 'Actuel', true]]);
    assert.deepEqual(worn('jeu de dés'), [['dice-set-random', 'Actuel', true]]);
  });

  test('before the first find, nothing says that dice can be changed', () => {
    assert.deepEqual(keys('jeu de dés', { foundDice: [] }), []);
    assert.ok(!keys('>', { foundDice: [] }).includes('command-dice-set'));
  });

  test('a thing of that name comes before the list', () => {
    const data = { ...SHEET, inventaire2_nom: 'Jeu de dés pipés' };
    assert.deepEqual(search('jeu de dés', { themes, foundDice, data }).slice(0, 2).map(({ title }) => title), ['Jeu de dés pipés', 'Gemmes']);
  });
});

describe('what players ask for, in their own words', () => {
  const data = withCompanion({
    ...SHEET, classe_armure: '17', vitesse: '9 m', px: '6500', caracteristique_incantation: 'sagesse',
  }, { nom_personnage: 'Brok', classe: 'Guerrier' });
  /** What Enter would carry out. */
  const first = (query: string) => search(query, { data, foundDice: ['ember'], themes: openThemes([]) })[0]?.key;
  const asks: Record<'fr' | 'en', readonly (readonly [query: string, key: string])[]> = {
    fr: [
      ['importer', 'command-import'], ['nouveau personnage', 'command-new-character'], ['nouvelle séance', 'command-session'], ['aide', 'command-shortcuts'], ['langues', 'command-proficiencies'], ['personnages', 'command-roster'],
      ['ca', 'fact-armor-class'], ['classe d’armure', 'fact-armor-class'], ['xp', 'fact-experience'], ['perception passive', 'fact-passive-perception'], ['dd des sorts', 'fact-spell-dc'], ['perception', 'skill-perception'],
      ['modifier les compétences', 'command-skills'], ['modifier la force', 'command-ability-force'], ['monnaie', 'command-coins'], ['personnalité', 'command-story'], ['notes du sac', 'command-bag-notes'], ['ordonner les sorts', 'command-order-sorts'], ['inventaire', 'section-equipement'],
      ['paramètres des dés', 'command-dice-settings'], ['taille des dés', 'command-throw-settings'], ['mode sombre', 'command-dark-tiles'], ['animations', 'command-reduce-motion'], ['effets critiques', 'command-critical-effects'], ['lancer à la main', 'command-manual-throw'], ['avantage au doigt', 'command-ask-roll-mode'], ['animer les dés', 'command-animated-dice'], ['raccourcis à une touche', 'command-key-shortcuts'], ['couleur des dés', 'dice-color-theme'],
      ['coller un json', 'command-paste'], ['json', 'command-json'], ['exporter tous les personnages', 'command-export-all'], ['lier un fichier', 'command-file'], ['photo de groupe', 'command-party-photo'],
      ['lancer 2d6', 'dice'], ['jette un d20', 'dice'], ['épuisement 2', 'state-exhaustion-level'],
    ],
    en: [
      ['import', 'command-import'], ['new character', 'command-new-character'], ['new session', 'command-session'], ['help', 'command-shortcuts'], ['ac', 'fact-armor-class'], ['armor class', 'fact-armor-class'], ['spell dc', 'fact-spell-dc'], ['edit skills', 'command-skills'], ['money', 'command-coins'], ['inventory', 'section-equipement'],
      ['dark mode', 'command-dark-tiles'], ['dice size', 'command-throw-settings'], ['dice color', 'dice-color-theme'], ['paste json', 'command-paste'], ['group photo', 'command-party-photo'], ['roll 2d6', 'dice'], ['exhaustion 2', 'state-exhaustion-level'],
    ],
  };
  for (const language of ['fr', 'en'] as const) {
    test(`leads where they expect: ${language}`, () => {
      try {
        setLanguage(language);
        assert.deepEqual(asks[language].map(([query]) => [query, first(query)]), asks[language]);
      } finally {
        setLanguage('fr');
      }
    });
  }

  test('a setting is turned over at once, and says how it stands', () => {
    const [entry] = search('réduire les animations', { preferences: { ...DEFAULT_PREFERENCES, reduceMotion: true } });
    assert.deepEqual([entry.detail, entry.actions[0].label], ['Activé', 'Désactiver']);
    const { effect } = entry.actions[0];
    assert.deepEqual(effect.type === 'preference' && effect.changes, { reduceMotion: false });
    // Without its animation, a throw has neither scene nor gesture.
    const offered = (query: string, animatedDice: boolean) => search(query, { preferences: { ...DEFAULT_PREFERENCES, animatedDice } }).some(({ key }) => key === `command-${query === 'effets critiques' ? 'critical-effects' : 'manual-throw'}`);
    assert.deepEqual(['effets critiques', 'lancer à la main'].flatMap((query) => [offered(query, true), offered(query, false)]), [true, false, true, false]);
    // Before the first find, a plain sheet would tell that there is something to find.
    const plain = (isNotebookFound: boolean, plainSheet: boolean) => search('fiche sobre', { isNotebookFound, preferences: { ...DEFAULT_PREFERENCES, plainSheet } }).some(({ key }) => key === 'command-plain-sheet');
    assert.deepEqual([plain(false, false), plain(true, false), plain(false, true)], [false, true, true]);
    // A theme that has its own tiles leaves no choice.
    assert.deepEqual(search('tuiles sombres', { data: { ...SHEET, theme: 'darkula' } }), []);
  });

  test('exhaustion is set to a level, and to none that does not exist', () => {
    assert.equal(run('épuisement 2').epuisement, '2');
    assert.deepEqual(search('épuisement 7').map(({ key }) => key).filter((key) => key === 'state-exhaustion-level'), []);
  });

  test('the colour of the dice is offered with them all, and never for a sun', () => {
    const keys = (dice: string) => search('couleur des dés', { data: { ...SHEET, jeu_de_des: dice } }).map(({ key }) => key);
    assert.equal(keys('gems').length, D20_COLORS.length);
    assert.deepEqual(keys('eclipse').filter((key) => key.startsWith('dice-color')), []);
  });
});

test('no command ever hints at a secret word', () => {
  // Not the English cry: it is also what every button says.
  const words = ['miaou', 'meow', 'pss pss', 'abracadabra', 'taverne', 'tavern', 'mimique', 'mimic', 'tricher', 'cheat', 'dracarys', 'nox', 'lumos', 'mellon', 'yeepee', 'pixel', 'insulte', 'insult', 'fuyez !!!', 'lire dans la marge', 'read the margin', 'tous les dés', 'tous mes dés', 'lance tous les dés', 'tous, sans exception', 'every one of them', 'each one of them', 'all of them', 'all my dice', 'every single die', 'roll them all', 'tour de dés', 'empiler', 'empiler les dés', 'dice tower', 'stack', 'stack the dice', 'fouiller sous la poussière', 'dig under the dust', 'haut haut bas bas gauche droite gauche droite b a', 'up up down down left right left right b a'];
  try {
    for (const language of ['fr', 'en'] as const) {
      setLanguage(language);
      for (const word of words) {
        assert.ok(readSecretWord(word), word);
        // Something the player wrote may look like one: that says nothing.
        assert.deepEqual(search(word, { isNotebookFound: true }).filter(({ key }) => key.startsWith('command-')).map(({ title }) => title), [], `${language} ${word}`);
      }
    }
  } finally {
    setLanguage('fr');
  }
});
