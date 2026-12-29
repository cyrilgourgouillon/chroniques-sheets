import assert from 'node:assert/strict';
import { test } from 'node:test';
import { updatePreferences } from '@/shared/preferences';
import { readLook } from '../avatarLook';
import { BEARD_NAMES } from './beard';
import { FROG_LASTS } from './frog';
import { HAIRSTYLE_NAMES } from './hair';
import { INK } from './layers';
import { AT_REST, drawPortrait, type Look } from './portrait';
import { SCENE_NAMES } from './scenes';
import { contourPixels, drawSprite, SPRITE } from './sprite';

const places = (contour: string) => contourPixels(contour).map((index) => [index % SPRITE.width, Math.floor(index / SPRITE.width)]);
const picture = (look?: Partial<Look>, options?: Parameters<typeof drawPortrait>[1]) => drawPortrait({ ...readLook({ classe: 'Barde' }), ...look }, options);
/** How many pixels two pictures of the same size do not share. */
const difference = (one: ReturnType<typeof picture>, other: ReturnType<typeof picture>) => one.pixels.filter((pixel, index) => String(pixel) !== String(other.pixels[index])).length;

test('a contour fills what it surrounds, and leaves its holes empty', () => {
  assert.deepEqual(places('M2 1h3v1h-1v1h-2Z'), [[2, 1], [3, 1], [4, 1], [2, 2], [3, 2]]);
  assert.deepEqual(places('M0 0h3v3h-3ZM1 1v1h1v-1Z').length, 8);
  assert.deepEqual(places('M46 0H60V1H46Z'), [[46, 0], [47, 0]]);
});

test('a shade stays within what it shades', () => {
  const { picture: drawn, ink } = drawSprite([[INK, 'M0 0h1v1h-1Z'], ['#ffffff', 'M1 0h1v1h-1Z'], ['#000000', 'M0 0h9v1h-9Z', 0.5]]);
  assert.deepEqual([drawn.at(1, 0), drawn.at(2, 0)], [[128, 128, 128], null]);
  assert.deepEqual([ink[0], ink[1]], [true, false]);
});

test('every place, state and framing draws a whole portrait', () => {
  for (const scene of SCENE_NAMES) {
    for (const health of ['well', 'hurt', 'down'] as const) {
      const full = picture({ scene, health });
      const bust = picture({ scene, health }, { bust: true });
      assert.deepEqual([full.width, full.height, bust.width, bust.height], [48, 56, 32, 32]);
      // Only the cut corners let the page show.
      assert.equal(full.pixels.filter((pixel) => !pixel).length, 24);
      assert.ok([...full.pixels, ...bust.pixels].every((pixel) => !pixel || pixel.every((channel) => Number.isInteger(channel) && channel >= 0 && channel <= 255)));
    }
  }
});

test('the character changes with the sheet, and stays still at 0 hit points', () => {
  const calm = picture();
  assert.ok(difference(calm, picture({ health: 'hurt' })) > 100);
  assert.ok(difference(calm, picture({ inspired: true })) > 100);
  const blink = difference(calm, picture({}, { pose: { eyes: 'shut', lift: 0 } }));
  assert.ok(blink > 0 && blink < 40, `${blink} pixels`);
  const jump = { pose: { eyes: 'happy', lift: 5 } } as const;
  assert.ok(difference(calm, picture({}, jump)) > 300);
  assert.equal(difference(picture({ health: 'down' }), picture({ health: 'down' }, jump)), 0);
  assert.equal(difference(calm, picture({}, { pose: AT_REST })), 0);
});

test('three candles watch over a fallen character: a failure blows one out, a success feeds the others', () => {
  const saves = (successes: number, failures: number) => picture({ health: 'down', deathSaves: { successes, failures } });
  const flames = (drawn: ReturnType<typeof picture>) => drawn.pixels.filter((pixel) => String(pixel) === '255,243,184').length;
  assert.ok(flames(saves(0, 0)) > flames(saves(0, 1)) && flames(saves(0, 1)) > flames(saves(0, 2)));
  assert.equal(flames(saves(0, 3)), 0);
  assert.ok(flames(saves(2, 1)) > flames(saves(0, 1)));
  // They are too small for the bust, and gone with the danger.
  assert.equal(difference(picture({ health: 'down' }, { bust: true }), picture({ health: 'down', deathSaves: { successes: 1, failures: 2 } }, { bust: true })), 0);
  assert.equal(difference(picture(), picture({ deathSaves: { successes: 1, failures: 0 } })), 0);
});

test('a fall drains the colours from the top, and waking up brings them back from the feet', () => {
  const at = (kind: 'falling' | 'waking', health: 'down' | 'hurt', moment: number) => picture({ health }, { pose: { ...AT_REST, happening: { kind, at: moment } } });
  const rowsApart = (one: ReturnType<typeof picture>, other: ReturnType<typeof picture>) => one.pixels.flatMap((pixel, index) => (String(pixel) === String(other.pixels[index]) ? [] : [Math.floor(index / one.width)]));
  const [begins, half] = [at('falling', 'down', 0.01), at('falling', 'down', 0.4)];
  assert.ok(Math.max(...rowsApart(begins, half)) < 40);
  assert.ok(Math.min(...rowsApart(at('waking', 'hurt', 0.01), at('waking', 'hurt', 0.4))) > 15);
  // Once awake, nothing is left of the night.
  assert.equal(difference(at('waking', 'hurt', 1), picture({ health: 'hurt' }, { pose: { eyes: 'shut', lift: 0 } })), 0);
});

test('a new metal runs down the frame, and leaves nothing of the old one', () => {
  const casting = (moment: number) => picture({ metal: 'gold' }, { pose: { ...AT_REST, happening: { kind: 'rising', casting: { from: 'silver', at: moment } } } });
  assert.equal(difference(casting(0), picture({ metal: 'silver' })), 0);
  assert.ok(difference(casting(0.5), picture({ metal: 'silver' })) > 60 && difference(casting(0.5), picture({ metal: 'gold' })) > 60);
  assert.equal(difference(casting(1), picture({ metal: 'gold' })), 0);
});

test('each hairstyle is a drawing of its own, long by default for a feminine character', () => {
  const drawn = HAIRSTYLE_NAMES.map((hairStyle) => picture({ hairStyle }));
  drawn.forEach((one, index) => drawn.slice(index + 1).forEach((other) => assert.ok(difference(one, other) > 10)));
  assert.equal(difference(picture(), picture({ hairStyle: 'short' })), 0);
  assert.equal(difference(picture({ feminine: true }), picture({ feminine: true, hairStyle: 'long' })), 0);
});

test('every species can grow every beard, and only dwarves and gnomes come with one', () => {
  for (const shape of ['human', 'elf', 'dwarf', 'gnome', 'halfling', 'orc', 'tiefling', 'dragonborn'] as const) {
    const drawn = BEARD_NAMES.map((beardStyle) => picture({ shape, beardStyle }));
    drawn.forEach((one, index) => drawn.slice(index + 1).forEach((other) => assert.ok(difference(one, other) > 3, shape)));
    const usual = { dwarf: 'full', gnome: 'short' }[shape as string] ?? 'none';
    assert.equal(difference(picture({ shape }), picture({ shape, beardStyle: usual })), 0, shape);
    assert.equal(difference(picture({ shape, feminine: true }), picture({ shape, feminine: true, beardStyle: 'none' })), 0, shape);
  }
});

test('a tight hat flattens what stands above the head, and scales grow no hair', () => {
  const hat = { style: 'cap', color: '#b84f48' };
  assert.equal(difference(picture({ hat, hairStyle: 'bun' }), picture({ hat, hairStyle: 'short' })), 0);
  assert.equal(difference(picture({ shape: 'dragonborn', hairStyle: 'curly' }), picture({ shape: 'dragonborn', hairStyle: 'shaved' })), 0);
});

test('clear glasses show the eyes and sunglasses cover them, even with a hat', () => {
  const hat = { style: 'wizard', color: '#b84f48' };
  for (const shape of ['human', 'dragonborn'] as const) {
    const bust = (glasses: Look['glasses'], eyes: typeof AT_REST.eyes = 'open') => picture({ shape, hat, glasses }, { bust: true, pose: { eyes, lift: 0 } });
    const plain = bust('none');
    const clear = bust('clear');
    const sun = bust('sun');
    assert.ok(difference(plain, clear) > 10, shape);
    assert.ok(difference(clear, sun) > 10, shape);
    assert.ok(difference(clear, bust('clear', 'shut')) > 0, shape);
    assert.equal(difference(sun, bust('sun', 'shut')), 0, shape);
  }
  assert.equal(readLook({ avatar_glasses: 'unknown' }).glasses, 'none');
});

test('a code from a damaged file draws nothing more', () => {
  const garment = { style: 'constructor', color: '#ffffff' };
  assert.equal(difference(picture({
    weapon: 'toString', hat: garment, hairStyle: 'valueOf', beardStyle: 'toString',
  }), picture({ weapon: 'none' })), 0);
});

test('a spell gone wrong leaves a frog in the place of the character, who then comes back', () => {
  const look = readLook({ avatar_race: 'elf' });
  const at = (frog?: number) => drawPortrait(look, { pose: { ...AT_REST, frog } });
  const [plain, frog, back] = [at(), at(20), at(FROG_LASTS)];
  assert.ok(frog.pixels.filter((pixel, index) => String(pixel) !== String(plain.pixels[index])).length > 400);
  assert.deepEqual(back.pixels, plain.pixels);
});

test('two famous names have something of their legend, and only as whole words', () => {
  assert.deepEqual(['Minsc', 'Vecna l’Archiliche', 'Minscarade', ''].map((name) => readLook({ nom_personnage: name }).fame), ['hamster', 'lostEye', null, null]);
  updatePreferences({ plainSheet: true });
  assert.equal(readLook({ nom_personnage: 'Minsc' }).fame, null);
  updatePreferences({ plainSheet: false });
  const drawn = (name: string) => drawPortrait(readLook({ nom_personnage: name })).pixels.map(String).join();
  assert.equal(new Set(['Minsc', 'Vecna', 'Isolde'].map(drawn)).size, 3);
});
