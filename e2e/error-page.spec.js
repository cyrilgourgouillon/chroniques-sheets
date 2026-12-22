import { readFile } from 'node:fs/promises';
import {
  expect, field, openApp, test,
} from './fixtures.js';

const ORIN = '22222222-2222-4222-8222-222222222222';
const ORIN_ALIAS = '1vcis082';

/** Adds a second character, then breaks the drawing of the first one only. */
async function breakTheSheet(page, message = 'Cannot read properties of undefined') {
  await openApp(page);
  await page.evaluate(([id, alias]) => {
    const saved = JSON.parse(localStorage.getItem('perso_characters'));
    const [first] = Object.values(saved.characters);
    saved.characters[id] = { ...first, id, data: { nom_personnage: 'Orin', classe: 'Magicien', niveau: '7' } };
    saved.routeAliases = { ...saved.routeAliases, [alias]: id };
    localStorage.setItem('perso_characters', JSON.stringify(saved));
  }, [ORIN, ORIN_ALIAS]);
  await page.addInitScript(([text, alias]) => {
    const { matchMedia } = window;
    // Read by a component while it renders: it stands for any bug in there.
    window.matchMedia = (query) => {
      if (window.location.hash === `#/characters/${alias}`) return matchMedia.call(window, query);
      throw new TypeError(text);
    };
  }, [message, ORIN_ALIAS]);
  await page.reload();
  await expect(page.locator('.app-error')).toBeVisible();
}

test('a broken sheet leaves a way out in the language of the app', async ({ page }) => {
  await breakTheSheet(page);

  await expect(page.getByRole('heading', { name: 'Échec critique' })).toBeFocused();
  await expect(page.getByText('Unexpected Application Error')).toHaveCount(0);
  await expect(page.getByText('Vos 2 personnages sont toujours enregistrés')).toBeVisible();
  const details = page.getByText('Cannot read properties of undefined');
  await expect(details).toBeHidden();
  await page.getByText('Détails techniques').click();
  await expect(details).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  // The backup is one the file menu takes back.
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Télécharger une sauvegarde' }).click(),
  ]);
  const backup = JSON.parse(await readFile(await download.path(), 'utf8'));
  expect(backup.metadata.type).toBe('collection');
  expect(Object.values(backup.characters).map(({ data }) => data.nom_personnage)).toEqual(['Kaela', 'Orin']);
});

test('the other characters still open from the error page', async ({ page }) => {
  await breakTheSheet(page);

  await expect(page.getByRole('button', { name: /Kaela/ })).toHaveCount(0);
  await page.getByRole('button', { name: /Orin/ }).click();
  await expect(field(page, 'nom_personnage')).toHaveValue('Orin');
});

test('puts the backup first when reloading did not help', async ({ page }) => {
  await breakTheSheet(page);
  const main = page.locator('.app-error-primary');
  await expect(main).toHaveText('Recharger la page');

  await main.click();
  await expect(page.getByText('Le problème est revenu après le rechargement.')).toBeVisible();
  await expect(main).toHaveText('Télécharger une sauvegarde');
});

test('speaks of a new version when a file of the old one is gone', async ({ page }) => {
  await breakTheSheet(page, 'Failed to fetch dynamically imported module: /assets/old.js');

  await expect(page.getByRole('heading', { name: 'Nouvelle version' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Orin/ })).toHaveCount(0);
});
