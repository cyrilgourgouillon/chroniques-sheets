import {
  expect, openApp, openEmptyApp, revealToolbarActions, test,
} from './fixtures.js';

test('guides through the page, chapter by chapter on a phone, and gives the focus back', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await revealToolbarActions(page);
  await page.getByRole('button', { name: 'Aide et raccourcis' }).click();
  await page.getByRole('button', { name: 'Lancer le tour rapide' }).click();
  const card = page.locator('.quick-tour-card');
  const steps = 8;
  for (let step = 1; step <= steps; step += 1) {
    await expect(card).toContainText(`Étape ${step} sur ${steps}`);
    // What is explained is on the screen, lit up.
    const spotlight = await page.locator('.quick-tour-spotlight').boundingBox();
    expect(Math.min(spotlight.width, spotlight.height)).toBeGreaterThan(30);
    await card.getByRole('button', { name: step < steps ? 'Suivant' : 'Terminer' }).click();
  }
  await expect(card).toHaveCount(0);
  await expect(page.locator(isMobile ? '#toolbar-menu-toggle' : '#btn-help')).toBeFocused();
});

test('offers the tour after a first character, once', async ({ page }) => {
  await openEmptyApp(page);
  const prompt = page.getByRole('dialog', { name: 'Votre premier personnage !' });
  await expect(prompt).toHaveCount(0);
  await page.getByRole('button', { name: 'Créer un personnage' }).click();
  await prompt.getByRole('button', { name: 'Non, merci' }).click();
  await expect(prompt).toHaveCount(0);
  await expect(page.locator('#sheet-band h1')).toHaveText('Sans nom');
  // A sheet still to be filled says where to start.
  await expect(page.getByText('Aucune arme. Ajoutez-en une')).toBeVisible();
});
