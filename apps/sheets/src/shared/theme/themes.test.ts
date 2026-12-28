import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DICE_SETS } from '@/features/dice/model';
import {
  keepsItsTiles, isFoundTheme, openThemes, themeFoundWith, THEMES,
} from './themes';

const names = (themes: readonly { value: string }[]) => themes.map(({ value }) => value);

test('a theme that comes with dice shows once they are found, or when the sheet already wears it', () => {
  const free = names(openThemes([]));
  // Four lines of six.
  assert.equal(free.length, 24);
  assert.ok(free.every((theme) => !isFoundTheme(theme)));
  assert.deepEqual(names(openThemes(['bone', 'eclipse'])), [...free, 'eclipse']);
  assert.deepEqual(names(openThemes([], 'terminal')), [...free, 'terminal']);
  assert.equal(openThemes(DICE_SETS.map(({ id }) => id)).length, THEMES.length);
});

test('each of them comes with dice that exist', () => {
  const found = THEMES.filter(({ value }) => isFoundTheme(value));
  assert.deepEqual(names(found), ['copybook', 'terminal', 'obsidian', 'night', 'kintsugi', 'eclipse']);
  // One dice set gives each of them, and only one.
  assert.deepEqual(DICE_SETS.flatMap(({ id }) => themeFoundWith(id)?.value ?? []).sort(), names(found).sort());
  assert.equal(themeFoundWith('bone'), undefined);
  // They fill a line of their own.
  assert.equal(found.length, 6);
});

test('every theme has its colours', () => {
  const styles = readFileSync('apps/sheets/src/styles/foundations/themes.css', 'utf8');
  THEMES.forEach(({ value }) => {
    assert.match(styles, new RegExp(`^\\[data-theme='${value}'\\] \\{\\s+--stone: #[\\da-f]{6}; --stone-lit: #[\\da-f]{6};`, 'm'), value);
  });
  assert.deepEqual(names(THEMES.filter(({ value }) => keepsItsTiles(value))), ['vigil', 'darkula', 'monokai', 'synthwave', 'copybook', 'terminal', 'obsidian', 'night', 'kintsugi', 'eclipse']);
});

/** Where a colour is for the eye: in OKLab, a distance of 0.02 is hardly seen. */
function seen(hex: string) {
  const [red, green, blue] = [1, 3, 5].map((at) => {
    const share = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  const [long, middle, short] = [
    0.4122 * red + 0.5363 * green + 0.0515 * blue, 0.2119 * red + 0.6807 * green + 0.1074 * blue, 0.0883 * red + 0.2817 * green + 0.63 * blue,
  ].map(Math.cbrt);
  return [0.2105 * long + 0.7936 * middle - 0.0041 * short, 1.978 * long - 2.4286 * middle + 0.4506 * short, 0.0259 * long + 0.7828 * middle - 0.8087 * short];
}

test('no theme can be taken for another: their bars, their pages or their stones are far apart', () => {
  const styles = readFileSync('apps/sheets/src/styles/foundations/themes.css', 'utf8');
  const looks = THEMES.map(({ value }) => {
    const rule = new RegExp(`^\\[data-theme='${value}'\\] \\{([^}]*)\\}`, 'm').exec(styles)?.[1] ?? '';
    return { value, colors: ['stone', 'toolbar-end', 'page-a'].map((token) => seen(new RegExp(`--${token}: (#[\\da-f]{6})`).exec(rule)?.[1] ?? '')) };
  });
  looks.forEach(({ value, colors }, index) => looks.slice(index + 1).forEach((other) => {
    const apart = Math.max(...colors.map((color, part) => Math.hypot(...color.map((axis, at) => axis - other.colors[part][at]))));
    assert.ok(apart > 0.06, `${value}, ${other.value}: ${apart.toFixed(3)}`);
  }));
});
