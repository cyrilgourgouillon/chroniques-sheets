import { readFileSync } from 'node:fs';
import {
  ANY_SCREEN, clickToolbarAction, expect, expectSaved, openApp, test,
} from './fixtures.js';
import { openJsonEditor } from './helpers/commands.js';

const STORE = 'chroniques-des';
const settings = (page) => page.getByRole('dialog', { name: 'Paramètres de la fiche' });
const themeOf = (page) => expect(page.locator('body'));

async function startWith(page, finds) {
  await page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
  }, [STORE, finds]);
  await openApp(page);
}

test('says nothing of the themes to be found, then offers the one that comes with the dice', ANY_SCREEN, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await clickToolbarAction(page, 'Paramètres');
  const themes = settings(page).getByRole('radiogroup', { name: 'Apparence de la fiche' }).getByRole('radio');
  // The line of the current theme, then all of them.
  await expect(themes).toHaveCount(6);
  await expect(settings(page).getByRole('radio', { name: 'Guerrier' })).toBeChecked();
  await settings(page).getByRole('button', { name: 'Tous les thèmes' }).click();
  await expect(themes).toHaveCount(24);
  await expect(settings(page)).not.toContainText(/Éclipse|Cahier|Terminal(?!é)/);
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ found: ['eclipse'], eclipse: { by: 'luck', on: '2026-12-20T10:00:00Z', who: 'Kaela' } })), STORE);
  await page.reload();
  await clickToolbarAction(page, 'Le carnet');
  const notebook = page.getByRole('dialog', { name: 'Le carnet' });
  await notebook.getByRole('button', { name: 'Éclipse', exact: true }).click();
  await notebook.getByRole('button', { name: 'Porter le thème Éclipse' }).click();
  await expect(notebook).toContainText('La fiche porte le thème Éclipse.');
  await themeOf(page).toHaveAttribute('data-theme', 'eclipse');
  await page.keyboard.press('Escape');
  await clickToolbarAction(page, 'Paramètres');
  // The settings open folded, on the line of the theme that is worn.
  await expect(themes).toHaveCount(6);
  await expect(settings(page).getByRole('radiogroup', { name: 'Apparence de la fiche' }).getByRole('radio', { name: 'Éclipse' })).toBeChecked();
  await settings(page).getByRole('button', { name: 'Tous les thèmes' }).click();
  await expect(themes).toHaveCount(25);
  await expect(settings(page).getByRole('switch', { name: 'Tuiles sombres' })).toBeDisabled();
  // What is forgotten is given back.
  await settings(page).getByRole('button', { name: 'Replier les thèmes' }).click();
  await expect(themes).toHaveCount(6);
  await settings(page).getByRole('tab', { name: 'Dés' }).click();
  await settings(page).getByRole('button', { name: 'Oublier mes trouvailles' }).click();
  await settings(page).locator('[data-armed]').click();
  await themeOf(page).toHaveAttribute('data-theme', 'fighter');
  await settings(page).getByRole('tab', { name: 'Apparence' }).click();
  await settings(page).getByRole('button', { name: 'Tous les thèmes' }).click();
  await expect(themes).toHaveCount(24);
});

test('the card of the dice says that a theme comes with them', ANY_SCREEN, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startWith(page, { deeds: { jsonFixes: 4 } });
  const drawer = await openJsonEditor(page, 'Arbre');
  await drawer.getByRole('button', { name: /^life / }).click();
  await drawer.getByRole('button', { name: /^Modifier level/ }).click();
  await drawer.getByRole('textbox').press('Enter');
  // Looking is not enough: only what is changed counts.
  await expect(page.getByRole('region', { name: 'Pluie de code' })).toHaveCount(0);
  await drawer.getByRole('button', { name: /^Modifier level/ }).click();
  await drawer.getByRole('textbox').fill('6');
  await drawer.getByRole('textbox').press('Enter');
  await expect(page.getByRole('region', { name: 'Pluie de code' })).toContainText('Un thème vient avec : Terminal.');
  await page.getByRole('button', { name: 'Les prendre' }).click();
  await expectSaved(page, { jeu_de_des: 'code', niveau: '6' });
});

test('darkens the tiles of every character of this browser, and keeps the paper white', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  const tile = () => page.locator('.block').filter({ visible: true }).first().evaluate((block) => {
    const context = document.createElement('canvas').getContext('2d');
    context.fillStyle = getComputedStyle(block).backgroundColor;
    context.fillRect(0, 0, 1, 1);
    return context.getImageData(0, 0, 1, 1).data[1];
  });
  expect(await tile()).toBeGreaterThan(200);
  await clickToolbarAction(page, 'Paramètres');
  await settings(page).getByRole('switch', { name: 'Tuiles sombres' }).check();
  await settings(page).getByRole('button', { name: 'Terminé' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-tiles', 'dark');
  expect(await tile()).toBeLessThan(60);
  await page.emulateMedia({ media: 'print' });
  expect(await tile()).toBeGreaterThan(200);
  // It is a comfort of the reader, not a trait of the character.
  await expectSaved(page, { nom_personnage: 'Kaela' });
  expect(await page.evaluate(() => localStorage.getItem('perso_characters'))).not.toContain('darkTiles');
});

/** Small words, on what is behind them: from the tokens, as the stylesheet mixes them. */
const READ = [
  ['--ink', 'var(--section-bg)'], ['--ink', 'var(--paper)'], ['--ink-light', 'var(--section-bg)'], ['--ink-light', 'var(--paper)'],
  ['--note', 'var(--section-bg)'], ['--note', 'color-mix(in oklab, var(--stone) 20%, var(--paper))'],
  ['--accent', 'var(--tint)'], ['--accent', 'var(--section-bg)'], ['--accent', 'color-mix(in oklab, var(--accent) 13%, var(--parch))'],
  ['--on-accent', 'var(--accent)'], ['--on-d20', 'var(--d20)'], ['--gold-text', 'var(--section-bg)'], ['--alarm', 'var(--paper)'],
  // The syntax of the code editors. The other themes have their ink there.
  ['--syn-function', 'var(--paper)'], ['--syn-string', 'var(--section-bg)'], ['--syn-type', 'var(--section-bg)'], ['--syn-type', 'var(--parch)'],
  ['--syn-keyword', 'color-mix(in oklab, var(--accent) 13%, var(--parch))'], ['--syn-number', 'color-mix(in oklab, var(--stone) 20%, var(--paper))'], ['--syn-number', 'color-mix(in oklab, var(--d8) 20%, var(--paper))'],
  ['--added', 'var(--paper)'], ['--removed', 'var(--paper)'],
  // The bars and the page, which are pale in one of them, and the dice that are cut out of the bars.
  ['--on-band', 'var(--toolbar-start)'], ['--on-band', 'var(--toolbar-end)'], ['--on-band', 'var(--page-a)'], ['--on-band', 'color-mix(in oklab, var(--page-a) 74%, var(--sunk))'], ['--glint', 'var(--toolbar-start)'], ['--deep', 'var(--on-band)'],
];

test('every theme can be read, with pale tiles and with dark ones', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the same colours');
  await openApp(page);
  const themes = [...readFileSync('packages/ui/src/themes.css', 'utf8').matchAll(/^\[data-theme='(\w+)'\] \{/gm)].map(([, theme]) => theme);
  expect(themes).toHaveLength(30);
  const unreadable = await page.evaluate(({ names, pairs }) => {
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const probe = document.body.appendChild(document.createElement('i'));
    const light = (color) => {
      probe.style.color = color;
      context.fillStyle = getComputedStyle(probe).color;
      context.fillRect(0, 0, 1, 1);
      const [red, green, blue] = [...context.getImageData(0, 0, 1, 1).data].map((channel) => {
        const share = channel / 255;
        return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue + 0.05;
    };
    const found = [];
    ['pale', 'dark'].forEach((tiles) => {
      document.documentElement.dataset.tiles = tiles;
      names.forEach((name) => {
        document.body.dataset.theme = name;
        pairs.forEach(([ink, ground]) => {
          const [one, other] = [light(`var(${ink})`), light(ground)];
          const contrast = Math.max(one, other) / Math.min(one, other);
          if (contrast < 4.5) found.push(`${tiles} ${name}: ${ink} on ${ground}, ${contrast.toFixed(2)}`);
        });
      });
    });
    return found;
  }, { names: themes, pairs: READ });
  expect(unreadable).toEqual([]);
});
