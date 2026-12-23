import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Color } from 'three';
import { DICE_SETS, gemOfDie } from './diceSets';
import {
  diceSetOf, drawOtherDice, hasRandomDice, RANDOM_DICE, randomDiceFor, setRandomPool,
} from './randomDice';
import { closestGem, GEMS } from './gems';

const colorsOf = ({ ramp, metal, edge = [] }: ReturnType<typeof gemOfDie>) => [...ramp, ...metal, ...edge];

test('in every set but that of the sun, the d20 carries a colour of the theme, and only it changes with the theme', () => {
  for (const { id } of DICE_SETS) {
    if (id === 'eclipse') continue; // eslint-disable-line no-continue -- nothing dyes the sun
    for (const { hue, ramp } of Object.values(GEMS)) {
      assert.ok(colorsOf(gemOfDie(id, 20, hue)).some((color) => (ramp as readonly string[]).includes(color)), `${id} ${hue}`);
    }
    if (id !== 'gems') assert.deepEqual(gemOfDie(id, 8, 0), gemOfDie(id, 8, 218));
  }
});

test('two gems, or two balls, never look the same in one hand', () => {
  for (const { hue } of Object.values(GEMS)) {
    const [gems, sprites, balls] = (['gems', 'pixels', 'billiards'] as const).map((set) => [4, 6, 8, 10, 12, 20].map((sides) => gemOfDie(set, sides, hue)));
    assert.equal(new Set(gems.map((gem) => gem.hue)).size, 6);
    assert.equal(new Set(sprites.map((gem) => gem.hue)).size, 6);
    // Far enough from each other to be told apart at a glance.
    const colors = balls.map(({ ramp }) => new Color(ramp[1]).convertLinearToSRGB());
    colors.forEach((one, index) => colors.slice(index + 1).forEach((other) => {
      assert.ok(Math.hypot(one.r - other.r, one.g - other.g, one.b - other.b) > 0.25, `${hue}: ${one.getHexString()} ${other.getHexString()}`);
    }));
  }
});

test('an unknown set falls back on the gems', () => {
  assert.equal(diceSetOf({}), 'gems');
  assert.equal(diceSetOf({ jeu_de_des: 'platine' }), 'gems');
  assert.equal(diceSetOf({ jeu_de_des: 'bone' }), 'bone');
});

test('dice taken at random change with each roll, among those that were found, and not while they lie there', () => {
  const sheet = { jeu_de_des: RANDOM_DICE };
  assert.deepEqual([hasRandomDice(sheet), hasRandomDice({ jeu_de_des: 'bone' }), hasRandomDice({})], [true, false, false]);
  // Nothing found: only the gems.
  setRandomPool([]);
  assert.deepEqual([randomDiceFor(1), randomDiceFor(2), diceSetOf(sheet)], ['gems', 'gems', 'gems']);
  const pool = ['gems', 'bone', 'steel', 'opal'];
  setRandomPool(['bone', 'steel', 'opal']);
  const seen = Array.from({ length: 200 }, (_, index) => {
    const ready = diceSetOf(sheet);
    const set = randomDiceFor(index + 3);
    // Those that were made ready are those that are thrown, and asking again changes nothing.
    assert.equal(set, index ? ready : set);
    assert.equal(randomDiceFor(index + 3), set);
    return set;
  });
  assert.deepEqual([...new Set(seen)].sort(), [...pool].sort());
  assert.ok(seen.slice(1).every((set, index) => index === 0 || set !== seen[index]));
  assert.ok(pool.includes(drawOtherDice()));
  // A set that is no longer there cannot come.
  setRandomPool(['bone']);
  assert.ok(['gems', 'bone'].includes(diceSetOf(sheet)));
  setRandomPool([]);
});

test('each theme shows the dice sets with the gem that its d20 is thrown with', () => {
  const themes = [...readFileSync('src/styles/foundations/themes.css', 'utf8').matchAll(/\[data-theme='(\w+)'\] \{([^}]*)\}/g)];
  assert.equal(themes.length, 12);
  themes.forEach(([, theme, styles]) => {
    const accent = /--red: (#\w{6})/.exec(styles)?.[1] ?? '';
    const photos = /--dice-photos: url\('..\/..\/(features\/dice\/photos\/(\w+)\.webp)'\)/.exec(styles);
    assert.equal(photos?.[2], closestGem(new Color(accent).getHSL({ h: 0, s: 0, l: 0 }).h * 360), theme);
    assert.ok(existsSync(`src/${photos?.[1]}`), theme);
  });
});
