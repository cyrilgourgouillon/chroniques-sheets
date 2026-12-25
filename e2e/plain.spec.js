import {
  ANY_SCREEN, clickToolbarAction, expect, finishPanel, openApp, openChapter, openSettings, panel, test,
} from './fixtures.js';
import { runCommand, searchQuery } from './helpers/commands.js';
import { nextRolls, rollNormally } from './helpers/dice.js';

const NOTEBOOK = 'chroniques-des';
const DAY = { on: '2026-12-22T10:00:00.000Z', who: 'Isolde' };
/** A notebook where everything is about to happen: one more of anything, and there is something to show. */
const ON_THE_BRINK = {
  found: ['ember', 'frost'],
  hasCat: true,
  cat: { name: 'Biscotte' },
  memories: { mellon: DAY },
  deeds: {
    naturalTwenties: 9, naturalOnes: 9, nights: 12, highestBlows: 4, returns: 2, heldSpells: 4, deathSaves: 5, handThrows: 29, copies: 2, touches: 49, jsonFixes: 4,
  },
};
/** Everything that the app never announces, wherever it shows. */
const SURPRISES = [
  '.dice-gift', '.discovery-notice', '.secret-stage', '.night-veil', '.fireworks', '.no-die', '.jail', '.moth', '.whelp', '.race', '.grave', '.credits', '.seal', '.cat-visit', '.spot-cat', '.spot-fire', '.news-dot', '#btn-notebook', '.sealed-set', '.stat-finds',
].join(', ');

const readNotebook = (page) => page.evaluate((key) => localStorage.getItem(key), NOTEBOOK);

async function openPlainSheet(page) {
  await page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
  }, [NOTEBOOK, ON_THE_BRINK]);
  await openApp(page);
  await openSettings(page, 'Affichage');
  const plain = page.getByRole('switch', { name: /^Fiche sobre/ });
  await expect(plain).not.toBeChecked();
  await plain.press('Space');
  await expect(plain).toBeChecked();
  await page.getByRole('button', { name: 'Terminé' }).click();
  return readNotebook(page);
}

/** Lets the dice land on these faces, then leave the table. */
async function land(page, rolls, button) {
  await nextRolls(page, rolls);
  await rollNormally(button);
  await expect(page.locator('.dice-flash-total')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.dice-flash')).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('a plain sheet says nothing of what could be found, until there is something', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  await openSettings(page, 'Affichage');
  await expect(page.getByRole('switch', { name: /^Réduire les animations/ })).toBeVisible();
  await expect(page.getByRole('switch', { name: /^Fiche sobre/ })).toHaveCount(0);
});

test('a plain sheet has no surprise in store for the dice, the purse, a rest or a death', async ({ page }) => {
  const before = await openPlainSheet(page);
  const surprises = page.locator(SURPRISES);
  const initiative = page.getByRole('button', { name: 'Lancer Initiative, +2' });
  // The tenth natural 20, then two natural 1s in a row.
  for (const value of [20, 1, 1]) await land(page, [[value, 20]], initiative);
  await expect(surprises).toHaveCount(0);

  // As much insistence as one likes on the d20, and on the logo.
  const launcher = page.locator('#dice-launcher, .chapters-die').filter({ visible: true });
  await launcher.evaluate((die) => { for (let tap = 0; tap < 24; tap += 1) die.click(); });
  await page.locator('.bar-brand svg').evaluate((die) => { for (let tap = 0; tap < 24; tap += 1) die.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
  await expect(surprises).toHaveCount(0);

  await openChapter(page, 'Sac');
  for (const change of ['+5 po', '-5 po', '+90000 po']) await runCommand(page, change);
  await expect(surprises).toHaveCount(0);

  await openChapter(page, 'Combat');
  await page.getByRole('button', { name: 'Repos long' }).click();
  await expect(panel(page).getByRole('img', { name: /feu/i }).first()).toBeVisible();
  await expect(panel(page).getByRole('img', { name: /chat|Biscotte/i })).toHaveCount(0);
  await expect(surprises).toHaveCount(0);
  await finishPanel(page, 'Finir le repos long');

  const life = page.getByRole('group', { name: 'Points de vie' });
  await life.getByRole('textbox', { name: 'Points de vie à retirer ou à rendre' }).fill('99');
  await life.getByRole('button', { name: 'Dégâts' }).click();
  for (const value of [4, 5, 6]) await land(page, [[value, 20]], page.getByRole('button', { name: 'Lancer une sauvegarde contre la mort' }));
  await expect(life.getByRole('group', { name: /^Échecs : 3 sur 3/ })).toBeVisible();
  await expect(life.getByRole('button', { name: 'Se recueillir' })).toHaveCount(0);
  await expect(surprises).toHaveCount(0);

  await page.reload();
  await expect(surprises).toHaveCount(0);
  expect(await readNotebook(page)).toBe(before);
});

test('a plain sheet takes the secret words for any other, and only shows what it needs', ANY_SCREEN, async ({ page }) => {
  const before = await openPlainSheet(page);
  const surprises = page.locator(SURPRISES);
  for (const word of ['miaou', 'abracadabra', 'taverne', 'mimique', 'tricher', 'dracarys', 'nox', 'lumos', 'mellon', 'yeepee', '42', 'pixel', 'insulte-moi', 'fouiller sous la poussière', 'fuyez !!!', 'd0', '↑↑↓↓←→←→BA']) {
    const search = await searchQuery(page, word);
    await search.press('Enter');
    await expect(surprises, word).toHaveCount(0);
    await page.keyboard.press('Escape');
  }

  await expect(page.locator('.sheet-footer')).toContainText('♥');
  await expect(page.locator('.sheet-footer').getByRole('button')).toHaveCount(0);
  await openSettings(page, 'Dés');
  // Those that were found stay, and nothing tells of the others.
  await expect(page.getByRole('radiogroup', { name: 'Jeu de dés' }).getByRole('radio')).toHaveCount(4);
  await expect(page.locator('.dice-sets .hint')).toHaveCount(0);
  await expect(surprises).toHaveCount(0);
  await page.getByRole('button', { name: 'Terminé' }).click();
  await clickToolbarAction(page, 'Aide et raccourcis');
  await expect(page.getByRole('dialog', { name: 'Aide et raccourcis' })).not.toContainText(/poussière/);
  await page.keyboard.press('Escape');
  await runCommand(page, 'statistiques complètes');
  await expect(page.getByRole('dialog', { name: /Statistiques/ })).toBeVisible();
  await expect(surprises).toHaveCount(0);
  await page.keyboard.press('Escape');
  expect(await readNotebook(page)).toBe(before);

  // Back again: the notebook is where it was left, and nothing comes late.
  await openSettings(page, 'Affichage');
  await page.getByRole('switch', { name: /^Fiche sobre/ }).press('Space');
  await page.getByRole('button', { name: 'Terminé' }).click();
  await expect(page.locator('.dice-gift, .discovery-notice')).toHaveCount(0);
  await clickToolbarAction(page, 'Le carnet');
  await expect(page.getByRole('dialog', { name: 'Le carnet' })).toContainText('Biscotte');
});
