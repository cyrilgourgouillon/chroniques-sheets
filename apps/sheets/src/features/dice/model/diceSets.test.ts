import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Color } from 'three';
import {
  askedColorOf, D20_COLORS, d20ColorOf, DICE_SETS, diceColorOf, gemOfDie, hasOneColor, keepsItsD20,
  hueOfDye, NO_DYE, tintOf,
  diceSetOf, drawOtherDice, hasRandomDice, RANDOM_DICE, randomDiceFor, setRandomPool, closestGem, GEMS, channelsOfHex, hueOf, recolored,
} from '@chroniques/dice-3d';

const colorsOf = ({ ramp, metal, edge = [] }: ReturnType<typeof gemOfDie>) => [...ramp, ...metal, ...edge];

const gapOf = (one: number, other: number) => Math.min(Math.abs(one - other), 360 - Math.abs(one - other));

test('in every set but that of the sun, the d20 carries a colour of the theme', () => {
  for (const { id } of DICE_SETS) {
    if (id === 'eclipse') continue; // eslint-disable-line no-continue -- nothing dyes the sun
    for (const { hue, ramp } of Object.values(GEMS)) {
      const colors = colorsOf(gemOfDie(id, 20, hue));
      // The very colour of the gem, or the matter of the set turned to its hue.
      assert.ok(colors.some((color) => (ramp as readonly string[]).includes(color)) || gapOf(hueOf(channelsOfHex(colors[3])), hueOf(channelsOfHex(ramp[2]))) < 6, `${id} ${hue}`);
    }
  }
});

test('the other dice only follow in a set that is dyed as a whole, and then all of them do', () => {
  const whole = DICE_SETS.map(({ id }) => id).filter(hasOneColor);
  assert.deepEqual(whole, ['ember', 'obsidian', 'fate', 'code', 'paper', 'phylactery', 'kintsugi', 'jelly', 'forgotten']);
  for (const { id } of DICE_SETS) {
    if (whole.includes(id)) {
      // The pages of the monk are of several pigments, until somebody asks for a single one.
      if (id !== 'forgotten') assert.deepEqual(gemOfDie(id, 8), gemOfDie(id, 12), id);
      assert.deepEqual(gemOfDie(id, 8, 218), gemOfDie(id, 12, 218), id);
      assert.notDeepEqual(gemOfDie(id, 8, 0), gemOfDie(id, 8, 218), id);
    } else if (id !== 'gems') assert.deepEqual(gemOfDie(id, 8, 0), gemOfDie(id, 8, 218), id);
  }
});

test('a set of a single colour keeps it until another one is asked for', () => {
  assert.deepEqual([diceColorOf({}, 'code'), diceColorOf({}, 'gems'), diceColorOf({}, 'frost')], ['set', 'theme', 'theme']);
  assert.deepEqual([askedColorOf({}), diceColorOf({ couleur_d20: 'theme' }, 'code'), diceColorOf({ couleur_d20: 'sapphire' }, 'code')], [undefined, 'theme', 'sapphire']);
  assert.deepEqual([tintOf('code', NO_DYE), tintOf('frost', 'ruby')], [null, null]);
});

test('its scenes and its card take the hue of the gem, and nothing else of them changes', () => {
  const tint = tintOf('kintsugi', 'sapphire');
  const [glaze, gold] = ['#7fb3a2', '#eb9a12'].map((color) => recolored(color, tint));
  // The gold still mends, whatever the glaze.
  assert.equal(gold, '#eb9a12');
  assert.ok(gapOf(hueOf(channelsOfHex(glaze)), hueOf(channelsOfHex(GEMS.sapphire.ramp[2]))) < 8, glaze);
  const [before, after] = ['#7fb3a2', glaze].map((color) => channelsOfHex(color)).map((channels) => [Math.max(...channels), Math.min(...channels)]);
  assert.deepEqual(after, before);
  // Everything a style may write, and nothing that only looks like it.
  const written = "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 90 60'%3E%3Cpath stroke='%2300ff60' d='M0 22L14 30'/%3E\"), rgb(0 255 96 / .5), #00ff60, #ffffff";
  const turned = recolored(written, tintOf('code', 'ruby'));
  assert.ok(turned.includes("viewBox='0 0 90 60'") && turned.includes('M0 22L14 30') && turned.endsWith('#ffffff'));
  assert.ok(!turned.includes('00ff60') && !turned.includes('0 255 96'));
  assert.match(recolored('34 240 104', tintOf('code', 'ruby')), /^\d+ \d+ \d+$/);
});

test('the hue of a dye is the one that the 3D scene has always read', () => {
  for (const color of ['#974940', '#0b63ce', '#7a5f00', '#30f8a1', '#808080']) assert.ok(Math.abs((hueOfDye(color) ?? -1) - new Color(color).getHSL({ h: 0, s: 0, l: 0 }).h * 360) < 1e-6, color);
  assert.deepEqual([hueOfDye(NO_DYE), hueOfDye(''), hueOfDye('amber')], [undefined, undefined, GEMS.amber.hue]);
});

test('without the theme, the d20 is one of its set, and no other die has its colour', () => {
  for (const { id } of DICE_SETS) {
    const [own, eight] = [gemOfDie(id, 20), gemOfDie(id, 8)];
    if (keepsItsD20(id)) assert.equal(own.inside, 'star');
    // Each die has a colour in these four. In the others, they are all alike.
    else if (['gems', 'pixels', 'billiards', 'forgotten'].includes(id)) assert.equal(new Set([4, 6, 8, 10, 12, 20].map((sides) => gemOfDie(id, sides).ramp[1])).size, 6, id);
    else assert.deepEqual(own, eight, id);
  }
});

test('the d20 can be of a gem that no theme changes, and the page knows it as the dice do', () => {
  assert.deepEqual([{}, { couleur_d20: 'mauve' }, ...D20_COLORS.map((color) => ({ couleur_d20: color }))].map(d20ColorOf), ['theme', 'theme', ...D20_COLORS]);
  const styles = readFileSync('apps/sheets/src/styles/foundations/diceColors.css', 'utf8');
  const ruleOf = (color: string) => new RegExp(`^body\\[data-d20='${color}'\\] \\{([^}]*)\\}`, 'm').exec(styles)?.[1] ?? '';
  Object.entries(GEMS).forEach(([name, { hue, ramp }]) => {
    const rule = ruleOf(name);
    assert.ok(rule.includes(`--d20: ${ramp[2]}; `) && rule.includes(`--dice-dye: ${name}; `) && rule.includes(`/${name}.webp'`), name);
    // The die that had this gem gets the ruby in exchange, there too.
    const [swapped] = [4, 6, 8, 10, 12].filter((sides) => gemOfDie('gems', sides, hue) !== gemOfDie('gems', sides));
    assert.equal(/--d(\d+): #d01f45/.exec(rule.replace('--d20', ''))?.[1], swapped && String(swapped), name);
  });
  assert.match(ruleOf('set'), /--dice-dye: none; .*own\.webp/);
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
  const themes = [...readFileSync('apps/sheets/src/styles/foundations/diceColors.css', 'utf8').matchAll(/^\[data-theme='(\w+)'\] \{([^}]*)\}/gm)];
  const palettes = readFileSync('packages/ui/src/themes.css', 'utf8');
  assert.equal(themes.length, 30);
  themes.forEach(([, theme, styles]) => {
    const accent = new RegExp(`^\\[data-theme='${theme}'\\] \\{\\s+--stone: (#\\w{6})`, 'm').exec(palettes)?.[1] ?? '';
    const photos = /--dice-photos: url\('@chroniques\/dice-3d\/(photos\/(\w+)\.webp)'\)/.exec(styles);
    assert.equal(photos?.[2], closestGem(new Color(accent).getHSL({ h: 0, s: 0, l: 0 }).h * 360), theme);
    assert.ok(existsSync(`packages/dice-3d/src/${photos?.[1]}`), theme);
  });
  assert.ok(existsSync('packages/dice-3d/src/photos/own.webp'));
});
