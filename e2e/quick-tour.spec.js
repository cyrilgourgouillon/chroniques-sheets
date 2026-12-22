import {
  clickSheetTool, clickToolbarAction, expect, openApp, openEmptyApp, test,
} from './fixtures.js';

function spotlightEncloses(page, selector) {
  return page.locator('.quick-tour-spotlight').evaluate((spotlight, targetSelector) => {
    const target = document.querySelector(targetSelector);
    if (!target) return false;
    const highlightRect = spotlight.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    return highlightRect.left <= targetRect.left
      && highlightRect.right >= targetRect.right
      && highlightRect.top <= targetRect.top
      && highlightRect.bottom >= targetRect.bottom;
  }, selector);
}

test('guides through the sheet and restores focus when closed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  const launcher = page.locator('#shortcuts-launcher');

  await clickSheetTool(page, 'Afficher les raccourcis clavier');
  const shortcuts = page.getByRole('dialog', { name: 'Raccourcis et commandes' });
  await shortcuts.getByRole('button', { name: 'Lancer le tour rapide' }).click();
  await expect(shortcuts).not.toBeVisible();
  const tour = page.locator('.quick-tour-card');
  await expect(tour).toBeVisible();
  await expect(tour.getByText('Étape 1 sur 18')).toBeVisible();
  await expect(page.locator('.quick-tour-spotlight')).toBeVisible();

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await expect.poll(() => page.locator('.quick-tour-backdrop-shade').nth(3).evaluate((element) => (
    Math.ceil(element.getBoundingClientRect().bottom) >= window.innerHeight
  ))).toBe(true);

  await tour.getByRole('button', { name: 'Suivant' }).click();
  await expect(page.getByRole('dialog', { name: 'Identité et portrait' })).toBeVisible();
  await tour.getByRole('button', { name: 'Suivant' }).click();
  await expect(page.getByRole('dialog', { name: 'Niveau et vitalité' })).toBeVisible();
  await expect.poll(() => spotlightEncloses(page, '.header-vitals-panel > div')).toBe(true);
  await tour.getByRole('button', { name: 'Suivant' }).click();
  await tour.getByRole('button', { name: 'Suivant' }).click();
  await expect(page.getByRole('dialog', { name: 'Combat' })).toBeVisible();
  await expect.poll(() => spotlightEncloses(page, '#section-combat')).toBe(true);

  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(launcher).toBeFocused();
});

test('does not offer a quick tour without a character', async ({ page }) => {
  await openEmptyApp(page);

  await expect(page.getByRole('button', { name: 'Tour rapide' })).toHaveCount(0);
  await expect(page.locator('.quick-tour-card')).toHaveCount(0);
});

async function addFirstCharacter(page) {
  await openEmptyApp(page);
  await page.getByRole('button', { name: 'Créer un personnage' }).click();
  const prompt = page.getByRole('dialog', { name: 'Votre premier personnage !' });
  await expect(prompt).toBeVisible();
  await expect(prompt.getByText('Vous venez de créer ou d’importer votre premier personnage. Voulez-vous découvrir l’application avec un tour rapide ?')).toBeVisible();
  const yesButton = prompt.getByRole('button', { name: 'Oui, lancer le tour' });
  const noButton = prompt.getByRole('button', { name: 'Non, merci' });
  await expect(yesButton).toBeVisible();
  const yesBackground = await yesButton.evaluate((button) => getComputedStyle(button).backgroundColor);
  const noBackground = await noButton.evaluate((button) => getComputedStyle(button).backgroundColor);
  expect(yesBackground).not.toBe(noBackground);
  return prompt;
}

test('offers a quick tour after the first character is added', async ({ page }) => {
  const prompt = await addFirstCharacter(page);
  await expect(prompt.getByRole('button', { name: 'Non, merci' })).toBeVisible();
  await prompt.getByRole('button', { name: 'Oui, lancer le tour' }).click();

  await expect(prompt).not.toBeVisible();
  await expect(page.locator('.quick-tour-card')).toBeVisible();
});

test('lets the user decline the first-character tour', async ({ page }) => {
  const prompt = await addFirstCharacter(page);
  await prompt.getByRole('button', { name: 'Non, merci' }).click();

  await expect(prompt).not.toBeVisible();
  await expect(page.locator('.quick-tour-card')).toHaveCount(0);
});

test('offers a quick tour after importing the first character', async ({ page }) => {
  await openEmptyApp(page);
  await clickToolbarAction(page, 'Fichier');
  const fileDialog = page.getByRole('dialog', { name: 'Fichier' });
  await fileDialog.getByRole('button', { name: 'Charger', exact: true }).click();
  const chooser = page.waitForEvent('filechooser');
  await fileDialog.getByRole('button', { name: 'Importer un personnage' }).click();
  await (await chooser).setFiles({
    name: 'premier-personnage.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ nom_personnage: 'Mira', niveau: '2' })),
  });

  const prompt = page.getByRole('dialog', { name: 'Votre premier personnage !' });
  await expect(prompt).toBeVisible();
  await expect(prompt.getByText('Vous venez de créer ou d’importer votre premier personnage. Voulez-vous découvrir l’application avec un tour rapide ?')).toBeVisible();
});

test('adapts the tour to the combat summary', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await clickToolbarAction(page, 'Résumé');
  await expect(page.locator('main')).toHaveAttribute('data-view', 'combat-summary');
  await page.locator('#shortcuts-launcher').click();
  await page.getByRole('dialog', { name: 'Raccourcis et commandes' })
    .getByRole('button', { name: 'Lancer le tour rapide' }).click();

  const tour = page.locator('.quick-tour-card');
  await expect(tour.getByText('Étape 1 sur 7')).toBeVisible();
  await tour.getByRole('button', { name: 'Suivant' }).click();
  await expect(page.getByRole('dialog', { name: 'Statistiques de combat' })).toBeVisible();
  await expect.poll(() => page.locator('.summary-stat-strip').evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return top >= 0 && bottom <= window.innerHeight;
  })).toBe(true);

  await page.keyboard.press('Escape');
});
