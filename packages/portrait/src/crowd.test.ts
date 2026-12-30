import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BEARDS, BOTTOMS, GAZES, HAIRSTYLES, HATS, MOODS, OBJECTS, OVERS, PLACES, RACES, SECOND_OBJECTS, TOPS,
} from './choices';
import {
  CLOTHES, HAIR_COLORS, OBJECT_COLORS, SKIN_COLORS,
} from './colors';
import {
  drawAlike, drawGroup, drawGuest, GROUP, introduced, settledGuest, TRADES,
} from './crowd';
import { PORTRAIT_FIELDS } from './format';
import { holdsBoth } from './pixels/held';

const ANSWERS: Record<string, readonly { value: string }[]> = {
  avatar_race: RACES, avatar_mood: MOODS, avatar_skin_color: SKIN_COLORS, avatar_hair_color: HAIR_COLORS, avatar_hair_style: HAIRSTYLES, avatar_beard_style: BEARDS, avatar_shirt_style: TOPS, avatar_shirt_color: CLOTHES, avatar_trousers_style: BOTTOMS, avatar_trousers_color: CLOTHES, avatar_over: OVERS, avatar_over_color: OBJECT_COLORS, avatar_hat_style: HATS, avatar_hat_color: CLOTHES, avatar_glasses: GAZES, avatar_weapon: OBJECTS, avatar_weapon_color: OBJECT_COLORS, avatar_second_item: SECOND_OBJECTS, avatar_second_item_color: OBJECT_COLORS, avatar_scene: PLACES,
};

test('a trade only wears and holds what the workshop has', () => {
  for (const { value: trade } of TRADES) {
    for (let turn = 0; turn < 80; turn += 1) {
      const { fields } = drawGuest({ trade, language: 'fr' });
      for (const [field, value] of Object.entries(fields)) {
        assert.ok(PORTRAIT_FIELDS.includes(field), field);
        if (ANSWERS[field]) assert.ok(ANSWERS[field].some((answer) => answer.value === value), `${trade}: ${field} ${value}`);
      }
      assert.ok(!(holdsBoth(fields.avatar_weapon) && fields.avatar_second_item));
    }
  }
});

test('a group has eight trades, or the one that was asked for', () => {
  assert.equal(new Set(drawGroup({ language: 'fr' }).map(({ trade }) => trade)).size, GROUP);
  const smiths = drawGroup({ trade: 'smith', race: 'dwarf', language: 'fr' });
  assert.ok(smiths.every(({ trade, fields }) => trade === 'smith' && fields.avatar_race === 'dwarf'));
  assert.ok(smiths.every(({ fields }) => (fields.avatar_gender === 'female' ? ['Forgeronne', 'Naine'] : ['Forgeron', 'Nain']).join() === [fields.classe, fields.espece].join()));
  assert.equal(drawGuest({ trade: 'priest', isFeminine: true, language: 'en' }).fields.classe, 'Priestess');
});

test('those of the same kind wear the same clothes, and have their own face', () => {
  const guard = drawGuest({ trade: 'guard', race: 'human', language: 'fr' });
  const patrol = drawAlike(guard, 7, 'fr');
  assert.equal(patrol.length, 7);
  for (const { trade, fields } of patrol) {
    assert.equal(trade, 'guard');
    for (const field of ['avatar_race', 'avatar_shirt_style', 'avatar_shirt_color', 'avatar_hat_style', 'avatar_weapon']) assert.equal(fields[field], guard.fields[field], field);
    assert.equal(fields.nom_personnage, undefined);
  }
  assert.ok(new Set(patrol.map(({ fields }) => JSON.stringify(fields))).size > 4);
});

test('somebody from a sheet keeps their class and their words, and gets the answers that it left open', () => {
  const { trade, fields } = settledGuest({
    nom_personnage: 'Isolde', classe: 'Barde', espece: 'Elfe des bois', avatar_race: 'elf', avatar_gender: 'female', avatar_hair_style: 'default', niveau: 7,
  }, 'fr');
  assert.equal(trade, 'bard');
  assert.deepEqual([fields.espece, fields.niveau, fields.avatar_hair_style, fields.avatar_beard_style, fields.avatar_scene], ['Elfe des bois', '7', 'long', 'none', 'tavern']);
  assert.equal(introduced({ trade, fields: { ...fields, avatar_gender: 'male' } }, 'fr').fields.espece, 'Elfe des bois');
  const fighter = settledGuest({ nom_personnage: 'Brok', classe: 'Guerrier', avatar_race: 'dwarf' }, 'fr');
  assert.deepEqual([fighter.trade, fighter.fields.espece, fighter.fields.avatar_beard_style], [null, 'Nain', 'full']);
  const band = drawAlike(fighter, 3, 'fr');
  assert.ok(band.every((one) => one.fields.classe === 'Guerrier' && one.fields.avatar_race === 'dwarf' && !one.fields.avatar_glasses));
});
