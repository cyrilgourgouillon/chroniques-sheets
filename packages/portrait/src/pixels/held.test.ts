import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BOTTOMS, GAZES, HATS, MOODS, OBJECTS, OVERS, RACES, SECOND_OBJECTS, TOPS,
} from '../choices';
import { appearanceOf } from '../appearance';
import { canBePainted, holdsBoth } from './held';
import { AT_REST, drawPortrait } from './portrait';

const drawn = (fields: Record<string, string>, options?: Parameters<typeof drawPortrait>[1]) => drawPortrait(appearanceOf(fields), options);
const apart = (one: ReturnType<typeof drawn>, other: ReturnType<typeof drawn>) => one.pixels.flatMap((pixel, index) => (String(pixel) === String(other.pixels[index]) ? [] : [index % one.width]));

test('each answer is a drawing of its own', () => {
  const asked = {
    avatar_weapon: OBJECTS, avatar_over: OVERS, avatar_shirt_style: TOPS, avatar_trousers_style: BOTTOMS, avatar_hat_style: HATS, avatar_glasses: GAZES, avatar_mood: MOODS,
  };
  for (const [field, answers] of Object.entries(asked)) {
    const pictures = answers.map(({ value }) => drawn({ [field]: value }));
    pictures.forEach((one, index) => pictures.slice(index + 1).forEach((other, next) => assert.ok(apart(one, other).length > 3, `${field}: ${answers[index].value}, ${answers[index + 1 + next].value}`)));
  }
});

test('the second object goes in the hand that the first one leaves free', () => {
  const alone = drawn({ avatar_weapon: 'mug' });
  for (const { value } of SECOND_OBJECTS.filter((answer) => answer.value !== 'none')) {
    const columns = apart(alone, drawn({ avatar_weapon: 'mug', avatar_second_item: value }));
    assert.ok(columns.length > 10 && Math.max(...columns) < 24, value);
  }
  // The same one twice is one in each hand.
  assert.ok(Math.min(...apart(drawn({ avatar_weapon: 'axe' }), drawn({ avatar_weapon: 'axe', avatar_second_item: 'axe' }))) > 24);
});

test('what takes both hands leaves none for a second object, which stays in the sheet', () => {
  for (const { value } of OBJECTS.filter((answer) => holdsBoth(answer.value))) {
    assert.deepEqual(drawn({ avatar_weapon: value, avatar_second_item: 'mug' }).pixels, drawn({ avatar_weapon: value }).pixels, value);
  }
  assert.ok(SECOND_OBJECTS.every(({ value }) => !holdsBoth(value)));
});

test('an object takes the colour it is given, and a shield that of the top until then', () => {
  for (const { value } of OBJECTS.filter((answer) => canBePainted(answer.value))) {
    assert.ok(apart(drawn({ avatar_weapon: value }), drawn({ avatar_weapon: value, avatar_weapon_color: 'lime' })).length > 3, value);
  }
  const shield = (more = {}) => apart(drawn({ avatar_weapon: 'shield', avatar_shirt_color: 'crimson', ...more }), drawn({ avatar_weapon: 'shield', avatar_shirt_color: 'navy', ...more })).filter((x) => x < 6).length;
  assert.ok(shield() > shield({ avatar_weapon_color: 'lime' }));
});

test('every species has the three moods, bearded or not, and none of them is forced on a sheet without one', () => {
  for (const { value: race } of RACES) {
    for (const beard of ['none', 'full']) {
      const pictures = [undefined, ...MOODS.map(({ value }) => value)].map((mood) => drawn({ avatar_race: race, avatar_beard_style: beard, ...(mood ? { avatar_mood: mood } : {}) }, { bust: true }));
      assert.equal(new Set(pictures.map(({ pixels }) => String(pixels))).size, 4, `${race}, ${beard}`);
    }
  }
});

test('even who sulks smiles when something good happens', () => {
  const happy = { pose: { ...AT_REST, eyes: 'happy' } } as const;
  assert.deepEqual(drawn({ avatar_mood: 'sulk' }, happy).pixels, drawn({ avatar_mood: 'smile' }, happy).pixels);
});
