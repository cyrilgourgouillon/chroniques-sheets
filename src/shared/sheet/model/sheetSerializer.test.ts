import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import type { SheetData } from '../types';
import { version as appVersion } from '../../../../package.json';
import { coerceFieldValues, parseSheet, serializeSheet } from './sheetSerializer';
import { classFeatureRecovery, classFeatureUsage, recoverClassFeatureUses } from './classFeatureUsage';

const sampleSheet = {
  nom_personnage: 'Kresk',
  classe: 'Guerrier',
  niveau: '5',
  theme: 'fighter',
  textarea_mode: 'visual',
  compact_weapons: 'true',
  compact_spells: 'false',
  combat_summary_layout: { attacks: false, coins: true },
  tri_competences: 'ability',
  force: '20',
  save_force: 'true',
  points_vie_max: '49',
  points_vie_actuel: '36',
  classe_armure: '16',
  perception: 'true',
  caracteristique_incantation: 'intelligence',
  magie_pacte: 'true',
  progression_sorts: 'half',
  emplacements_sorts_niveau_2: '2',
  emplacements_sorts_niveau_3: '',
  emplacement_sort_1_1: 'true',
  emplacement_sort_1_3: 'false',
  pc: '4',
  section_notes_replie: 'false',
  notes: 'Notes de campagne',
  arme1_nom: 'Pique',
  arme1_degats: '1d10 perforant',
  arme1_replie: 'true',
  capacite1: 'Second souffle',
  capacite1_replie: 'true',
  capacite_utilisee1: 'false',
  capacite1_repos_court: 'true',
  capacites_lignes: '1',
  sort1_nom: 'Bouclier',
  sort1_niveau: '1',
  sort1_replie: 'false',
  inventaire1_nom: 'Potion',
  inventaire1_quantite: '2',
  lien_magique1: 'Hache en argent',
  trait1: 'Endurance implacable',
  quete1_titre: 'Gnomes en garde',
  quete1_statut: 'terminee',
  quete1_replie: 'true',
  armes_lignes: '1',
  sorts_lignes: '1',
  liens_magiques_lignes: '1',
  quetes_lignes: '1',
};

/** The same sheet, as a version before 6.0 leaves it: its weapons and its features come back unfolded. */
const { arme1_replie: _weapon, capacite1_replie: _feature, ...unfoldedSheet } = sampleSheet;

const asObject = (data: SheetData) => JSON.parse(serializeSheet(data));

describe('sheetSerializer', () => {
  test('keeps spell components independent, including material-only legacy rows', () => {
    const known = [
      { nom: 'A', verbale: 'true', somatique: 'false' },
      { nom: 'B', somatique: 'true', materiel: 'true' },
      { nom: 'C', materiel: 'true' },
    ];
    const data = parseSheet(JSON.stringify({ character: {}, spells: { known } }), { validateFields: true });
    assert.equal(data.sort1_verbale, 'true');
    assert.equal(data.sort2_somatique, 'true');
    assert.equal(data.sort3_verbale, undefined);
    assert.deepEqual(JSON.parse(serializeSheet(data)).spells.known, known);
  });

  test('leaves the preferences of the browser out of files, old ones included', () => {
    const former = {
      reduce_motion: 'true', dismiss_dice_on_click: 'false', manual_dice_throw: 'true', dice_throw_power: '140', dice_size: '150',
    };
    assert.deepEqual(asObject({ nom_personnage: 'Kresk', ...former }), asObject({ nom_personnage: 'Kresk' }));
    const restored = parseSheet(JSON.stringify({
      character: { identity: { characterName: 'Kresk' } },
      settings: {
        theme: 'wizard', reduceMotion: 'true', diceThrowPower: '140', custom: 'kept',
      },
    }), { validateFields: true });
    // Read once, to seed the preferences of the browser.
    assert.equal(restored.reduce_motion, 'true');
    assert.equal(restored.dice_throw_power, '140');
    assert.deepEqual(asObject(restored).settings, { theme: 'wizard', textAreaMode: 'edit', custom: 'kept' });
  });

  test('keeps the dice of a character, and the colour of their d20', () => {
    const dice = { theme: 'wizard', jeu_de_des: 'steel', couleur_d20: 'sapphire' };
    const saved = asObject({ ...sampleSheet, ...dice });
    assert.deepEqual([saved.settings.theme, saved.settings.diceSet, saved.settings.d20Color], ['wizard', 'steel', 'sapphire']);
    const { theme, jeu_de_des: set, couleur_d20: color } = parseSheet(JSON.stringify(saved));
    assert.deepEqual({ theme, jeu_de_des: set, couleur_d20: color }, dice);
  });

  test('round-trips the favorite rolls and the hit die of a character', () => {
    const data = { ...sampleSheet, jets_favoris: [{ name: 'Potion', expression: '2d4+2' }], des_vie_type: '10' };
    const serialized = asObject(data);
    assert.deepEqual(serialized.favoriteRolls, [{ name: 'Potion', expression: '2d4+2' }]);
    assert.equal(serialized.life.hitDice.die, '10');
    assert.deepEqual(parseSheet(JSON.stringify(serialized), { validateFields: true }), data);
    assert.deepEqual(asObject({ ...sampleSheet, jets_favoris: [] }).favoriteRolls, []);
  });

  test('preserves named and legacy spell rolls in grouped JSON and rejects malformed entries', () => {
    const expressions = ['2d6+3', { expression: '1d8', name: 'Protection renforcée' }, ''];
    const serialized = serializeSheet({ ...sampleSheet, sort1_jets: expressions });
    assert.deepEqual(JSON.parse(serialized).spells.known[0].jets, expressions);
    assert.deepEqual(parseSheet(serialized, { validateFields: true }).sort1_jets, expressions);
    assert.throws(() => parseSheet('{"sort1_jets":["1d8",8]}', { validateFields: true }), /Invalid character field value/);
    assert.throws(() => parseSheet('{"sort1_jets":[{"expression":"1d8","name":8}]}', { validateFields: true }), /Invalid character field value/);
  });

  test('round-trips custom rolls on class features and weapons', () => {
    const data = {
      ...sampleSheet,
      capacite1_jets: ['2d6+3'],
      arme1_jets: ['1d8', '1d4+1'],
    };
    const serialized = asObject(data);
    assert.deepEqual(serialized.classFeatures[0].jets, ['2d6+3']);
    assert.deepEqual(serialized.weapons[0].jets, ['1d8', '1d4+1']);
    assert.deepEqual(parseSheet(JSON.stringify(serialized), { validateFields: true }), data);
    assert.throws(() => parseSheet('{"capacite1_jets":["1d8",8]}', { validateFields: true }), /Invalid character field value/);
    assert.throws(() => parseSheet('{"arme1_jets":["1d8",8]}', { validateFields: true }), /Invalid character field value/);
  });

  test('should serialize growable collections as arrays when converting the flat sheet model', () => {
    const serialized = asObject(sampleSheet);

    assert.equal(serialized.metadata.version, appVersion);
    assert.deepEqual(serialized.character.identity, {
      characterName: 'Kresk',
      class: 'Guerrier',
    });
    assert.deepEqual(serialized.life, {
      level: '5',
      hitPoints: { maximum: '49', current: '36' },
    });
    assert.deepEqual(serialized.characteristics.abilities, { force: '20' });
    assert.deepEqual(serialized.characteristics.savingThrows, { force: 'true' });
    assert.deepEqual(serialized.characteristics.skills.perception, { proficient: 'true' });
    assert.deepEqual(serialized.combat.armorClass, '16');
    assert.deepEqual(serialized.spells.casting.ability, 'intelligence');
    assert.deepEqual(serialized.spells.known, [{ niveau: '1', nom: 'Bouclier', replie: 'false' }]);
    assert.deepEqual(serialized.spellSlots, {
      pactMagic: 'true',
      progression: 'half',
      levels: [
        { level: 1, slots: [{ number: 1, used: 'true' }, { number: 3, used: 'false' }] },
        { level: 2, override: '2' },
        { level: 3, override: '' },
      ],
    });
    assert.deepEqual(serialized.weapons, [{ nom: 'Pique', degats: '1d10 perforant', replie: 'true' }]);
    assert.deepEqual(serialized.classFeatures, [
      {
        titre: 'Second souffle', repos_court: 'true', utilisee: 'false', replie: 'true',
      },
    ]);
    assert.deepEqual(serialized.equipment.inventory, [{ nom: 'Potion', quantite: '2' }]);
    assert.deepEqual(serialized.equipment.magicItems, ['Hache en argent']);
    assert.deepEqual(serialized.quests, [
      { titre: 'Gnomes en garde', statut: 'terminee', replie: 'true' },
    ]);
    assert.deepEqual(serialized.character.traits, ['Endurance implacable']);
    assert.equal(serialized.settings.theme, 'fighter');
    assert.equal(serialized.settings.textAreaMode, 'visual');
    assert.equal(serialized.settings.compactWeapons, 'true');
    assert.equal(serialized.settings.compactSpells, 'false');
    assert.deepEqual(serialized.settings.combatSummaryLayout, { attacks: false, coins: true });
    assert.equal(serialized.settings.skillSort, 'ability');
    assert.equal(serialized.settings.sections.notes.folded, 'false');
    assert.equal(serialized.notes.notes, 'Notes de campagne');
  });

  test('should preserve expanded weapon fields while retaining the legacy combined damage value', () => {
    const data = {
      ...sampleSheet,
      arme1_bonus_degats: '3',
      arme1_degats_de: '2d8',
      arme1_type_degats: 'perforant',
      arme1_botte: 'Poussée',
      arme1_proprietes: 'Allonge, Lourde, Forgée à la main',
      arme1_maitrise: 'true',
      arme1_caracteristique: 'force',
    };
    const serialized = asObject(data);
    const parsed = parseSheet(JSON.stringify(serialized));

    assert.deepEqual(serialized.weapons[0], {
      nom: 'Pique',
      bonus_degats: '3',
      degats: '1d10 perforant',
      degats_de: '2d8',
      type_degats: 'perforant',
      botte: 'Poussée',
      proprietes: 'Allonge, Lourde, Forgée à la main',
      maitrise: 'true',
      caracteristique: 'force',
      replie: 'true',
    });
    assert.equal(parsed.arme1_degats_de, '2d8');
    assert.equal(parsed.arme1_bonus_degats, '3');
    assert.equal(parsed.arme1_type_degats, 'perforant');
    assert.equal(parsed.arme1_botte, data.arme1_botte);
    assert.equal(parsed.arme1_proprietes, data.arme1_proprietes);
    assert.equal(parsed.arme1_maitrise, 'true');
    assert.equal(parsed.arme1_caracteristique, 'force');
  });

  test('should preserve the flat sheet model when round-tripping through v2', () => {
    assert.deepEqual(parseSheet(serializeSheet(sampleSheet)), sampleSheet);
  });

  test('should serialize and restore innate class features', () => {
    const data = { ...sampleSheet, capacite1_innee: 'true' };
    const serialized = asObject(data);

    assert.deepEqual(serialized.classFeatures[0], {
      titre: 'Second souffle',
      innee: 'true',
      repos_court: 'true',
      utilisee: 'false',
      replie: 'true',
    });
    assert.deepEqual(parseSheet(serializeSheet(data)), data);
  });

  test('round-trips a class feature counter and its recovery rules', () => {
    const data = {
      ...sampleSheet,
      capacite1_usages_max: '4',
      capacite1_usages_depenses: '2',
      capacite1_recup_court: 'partial',
      capacite1_recup_court_quantite: '1',
      capacite1_recup_long: 'all',
    };
    const [feature] = asObject(data).classFeatures;
    assert.equal(feature.usages_max, '4');
    assert.equal(feature.usages_depenses, '2');
    assert.equal(feature.recup_court, 'partial');
    assert.equal(feature.recup_court_quantite, '1');
    assert.equal(feature.recup_long, 'all');
    assert.deepEqual(parseSheet(serializeSheet(data)), data);
  });

  test('should import legacy envelopes and bare field maps when parsing old sheet data', () => {
    const legacyEnvelope = {
      metadata: { version: '1.1' },
      data: sampleSheet,
    };
    assert.deepEqual(parseSheet(JSON.stringify(legacyEnvelope)), unfoldedSheet);
    assert.deepEqual(parseSheet(JSON.stringify(sampleSheet)), unfoldedSheet);
  });

  test('keeps legacy feature use and recovery across flat, wrapped and grouped JSON', () => {
    const flat = {
      capacite1: 'Fougue',
      capacite_utilisee1: true,
      capacite1_repos_court: true,
      capacite2: 'Évasion',
      capacite2_innee: true,
    };
    const classFeatures = [
      { titre: 'Fougue', utilisee: true, repos_court: true },
      { titre: 'Évasion', innee: true },
    ];
    const formats = [flat, { data: flat }, { character: {}, lists: { classFeatures } }, { classFeatures }];

    for (const input of formats) {
      const data = parseSheet(JSON.stringify(input), { validateFields: true });
      assert.equal(data.capacite1, 'Fougue');
      assert.deepEqual(classFeatureUsage(data, 0), { remaining: 0, maximum: 1, spent: 1 });
      assert.equal(classFeatureUsage(data, 1), null);
      assert.equal(classFeatureRecovery(data, 0, 'court').mode, 'all');
      assert.equal(classFeatureRecovery(data, 0, 'long').mode, 'all');
      assert.equal(classFeatureUsage(recoverClassFeatureUses(data, 'long'), 0)!.remaining, 1);
      assert.equal(classFeatureUsage(parseSheet(serializeSheet(data)), 0)!.remaining, 0);
    }
  });

  test('should migrate the previous shared compact setting to both component settings', () => {
    const parsed = parseSheet(JSON.stringify({ compact_lists: 'true' }));

    assert.equal(parsed.compact_weapons, 'true');
    assert.equal(parsed.compact_spells, 'true');
    assert.equal('compact_lists' in parsed, false);
  });

  test('should import the earlier v2 envelope when parsing in-progress sheet data', () => {
    const previousV2 = {
      metadata: { version: '2.0' },
      character: { nom_personnage: 'Kresk', force: '20' },
      lists: {
        weapons: [{ nom: 'Pique' }],
        spells: [{ nom: 'Bouclier', niveau: '1' }],
        classFeatures: [{ titre: 'Second souffle' }],
        inventory: [{ nom: 'Potion', quantite: '2' }],
        magicItems: ['Hache'],
        quests: [{ titre: 'Gnomes' }],
        traits: ['Robuste'],
      },
    };
    const parsed = parseSheet(JSON.stringify(previousV2));

    assert.equal(parsed.nom_personnage, 'Kresk');
    assert.equal(parsed.force, '20');
    assert.equal(parsed.arme1_nom, 'Pique');
    assert.equal(parsed.sort1_nom, 'Bouclier');
    assert.equal(parsed.capacite1, 'Second souffle');
    assert.equal(parsed.inventaire1_quantite, '2');
    assert.equal(parsed.lien_magique1, 'Hache');
    assert.equal(parsed.quete1_titre, 'Gnomes');
    assert.equal(parsed.trait1, 'Robuste');
  });

  test('should read the 1.1 and 2.0 formats and write 2.0', () => {
    assert.deepEqual(parseSheet(JSON.stringify({ metadata: { version: '1.1' }, data: sampleSheet })), unfoldedSheet);
    const saved = serializeSheet(sampleSheet);
    assert.deepEqual(parseSheet(saved), sampleSheet);
    const { metadata, weapons } = JSON.parse(saved);
    assert.equal(metadata.version, appVersion);
    assert.ok(Array.isArray(weapons));
  });

  test('should preserve rows beyond defaults when legacy row counts are missing', () => {
    const legacy = {
      arme7_nom: 'Arc long',
      sort9_nom: 'Téléportation',
      capacite9: 'Fougue',
      inventaire3_nom: 'Ration',
      quete10_titre: 'Dernière quête',
      lien_magique4: 'Anneau',
      trait12: 'Trait',
    };
    const parsed = parseSheet(serializeSheet(legacy));

    assert.equal(parsed.arme7_nom, 'Arc long');
    assert.equal(parsed.sort9_nom, 'Téléportation');
    assert.equal(parsed.capacite9, 'Fougue');
    assert.equal(parsed.inventaire3_nom, 'Ration');
    assert.equal(parsed.quete10_titre, 'Dernière quête');
    assert.equal(parsed.lien_magique4, 'Anneau');
    assert.equal(parsed.trait12, 'Trait');
    assert.equal(parsed.armes_lignes, '7');
    assert.equal(parsed.sorts_lignes, '9');
    assert.equal(parsed.capacites_lignes, '9');
    assert.equal(parsed.inventaire_lignes, '3');
    assert.equal(parsed.quetes_lignes, '10');
    assert.equal(parsed.liens_magiques_lignes, '4');
  });

  test('should keep default row counts implicit when importing and exporting a sheet', () => {
    const legacy = { capacite_utilisee8: 'true', capacite8: 'Fougue' };
    const parsed = parseSheet(serializeSheet(legacy));

    assert.equal(parsed.capacites_lignes, undefined);
    assert.equal(parsed.capacite_utilisee8, 'true');
    assert.equal(parsed.capacite8, 'Fougue');
  });

  test('should normalize historical class-feature notes when importing legacy data', () => {
    const parsed = parseSheet(
      JSON.stringify({
        data: {
          capacite1: 'Second souffle',
          trait1: 'Second souffle: Récupère des points de vie',
        },
      }),
    );

    assert.equal(parsed.capacite1, 'Second souffle');
    assert.equal(parsed.capacite1_description, 'Récupère des points de vie');
  });

  test('should reject invalid JSON and malformed collections when importing a sheet', () => {
    assert.throws(() => parseSheet('{'), SyntaxError);
    assert.throws(() => parseSheet('[]'), /Expected a JSON object/);
    assert.throws(() => parseSheet(JSON.stringify({ character: [], lists: {} })), /Expected "character" to be an object/);
    assert.throws(() => parseSheet(JSON.stringify({ character: {}, lists: [] })), /Expected "lists" to be an object/);
    assert.throws(
      () => parseSheet(JSON.stringify({ character: {}, lists: { weapons: {} } })),
      /Expected "weapons" to be an array/,
    );
    assert.throws(
      () => parseSheet(JSON.stringify({ character: {}, lists: { quests: [null] } })),
      /Expected "quests\[0\]" to be an object/,
    );
    assert.throws(
      () => parseSheet(JSON.stringify({ character: {}, lists: { magicItems: [1] } })),
      /Expected "magicItems\[0\]" to be a string/,
    );
    assert.throws(
      () => parseSheet(JSON.stringify({ metadata: {}, character: { identity: 'Kresk' }, life: {} })),
      /Expected "character.identity.name" to contain an object/,
    );
    assert.throws(
      () => parseSheet(JSON.stringify({
        metadata: {}, character: {}, life: {}, weapons: {},
      })),
      /Expected "weapons" to be an array/,
    );
    assert.throws(
      () => parseSheet(JSON.stringify({
        metadata: {}, character: {}, life: {}, spellSlots: { levels: {} },
      })),
      /Expected "spellSlots.levels" to be an array/,
    );
  });

  test('should serialize the same sheet to the same text unless a timestamp is asked for', () => {
    assert.equal(serializeSheet(sampleSheet), serializeSheet(sampleSheet));
    assert.equal('generatedAt' in asObject(sampleSheet).metadata, false);
    assert.match(JSON.parse(serializeSheet(sampleSheet, { timestamp: true })).metadata.generatedAt, /^\d{4}-\d{2}-\d{2}T/);
  });

  test('should turn imported numbers and booleans into text and drop unusable values', () => {
    const parsed = parseSheet(JSON.stringify({
      character: { identity: { characterName: 123, species: { nested: true } } },
      life: { level: 5, inspiration: true, hitPoints: { current: null } },
    }));

    assert.equal(parsed.nom_personnage, '123');
    assert.equal(parsed.niveau, '5');
    assert.equal(parsed.inspiration, 'true');
    assert.equal('espece' in parsed, false);
    assert.equal('points_vie_actuel' in parsed, false);
  });

  test('should keep the structured layout settings when coercing values', () => {
    const layout = {
      top: ['header'], left: [], right: [], bottom: [],
    };
    assert.deepEqual(coerceFieldValues({
      tile_layout: layout,
      tile_order: ['header'],
      niveau: 3,
    }), {
      tile_layout: layout,
      tile_order: ['header'],
      niveau: '3',
    });
  });

  test('should never write imported section names through the object prototype', () => {
    const payload = {
      life: {},
      settings: { sections: { __proto__: { folded: 'true' } } },
      other: {
        section___proto___replie: 'true',
        safe_field: 'conservé',
      },
    };
    const parsed = parseSheet(JSON.stringify(payload));
    serializeSheet(parsed);

    assert.equal(({} as Record<string, unknown>).folded, undefined);
    assert.equal((Object.prototype as Record<string, unknown>).folded, undefined);
    assert.equal(parsed.safe_field, 'conservé');
    assert.equal(parsed.section___proto___replie, 'true');
    assert.equal(Object.prototype.hasOwnProperty.call(parsed, 'section___proto___replie'), true);
  });

  test('should ignore dangerous paths and keep a safe "other" payload', () => {
    const parsed = parseSheet(JSON.stringify({
      life: {},
      other: JSON.parse('{"__proto__":{"polluted":true},"constructor":"x","safe":"ok"}'),
    }));
    const serialized = JSON.parse(serializeSheet(parsed));
    const prototype = Object.prototype as Record<string, unknown>;

    assert.equal(({} as Record<string, unknown>).polluted, undefined);
    assert.equal(prototype.polluted, undefined);
    // Unknown `other` keys are forwarded as top-level legacy fields, so the
    // dangerous ones are dropped before the write path can ever see them.
    assert.equal(parsed.safe, 'ok');
    assert.equal(serialized.other.safe, 'ok');
    assert.equal(Object.prototype.hasOwnProperty.call(parsed, '__proto__'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(parsed, 'constructor'), false);
  });

  test('should bound huge row counts and sparse row indexes when serializing', () => {
    const legacy = { armes_lignes: '999999', arme250_nom: 'Arc' };
    const serialized = JSON.parse(serializeSheet(legacy));

    assert.equal(serialized.weapons.length, 200);
    assert.equal(serialized.weapons[199].nom, undefined);

    const hostile = JSON.parse('{"arme999999999_nom":"Arc"}');
    assert.equal(JSON.parse(serializeSheet(hostile)).weapons.length, 200);
    assert.equal(JSON.parse(serializeSheet({ trait999999999: 'x' })).character.traits.length, 200);
  });
});
