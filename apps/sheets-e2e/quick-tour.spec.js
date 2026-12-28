import {
  ANY_SCREEN, expect, openApp, openEmptyApp, revealToolbarActions, test,
} from './fixtures.js';

test('guides through the page, chapter by chapter on a phone, and gives the focus back', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await revealToolbarActions(page);
  await page.getByRole('button', { name: 'Aide et raccourcis' }).click();
  await page.getByRole('button', { name: 'Lancer le tour rapide' }).click();
  const card = page.locator('.quick-tour-card');
  const steps = 10;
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

test('guides through a fight or a level, opens what it tells about, and changes nothing', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  const openHelp = async () => {
    await revealToolbarActions(page);
    await page.getByRole('button', { name: 'Aide et raccourcis' }).click();
  };
  const card = page.locator('.quick-tour-card');
  const dice = page.locator(isMobile ? '.chapters-die' : '.dock-in');
  const before = await dice.boundingBox();
  await openHelp();
  await page.getByRole('button', { name: 'Guide : En combat, 7 étapes' }).click();
  await card.getByRole('button', { name: 'Suivant' }).click();
  // Nobody fights yet: the bar of the turn is drawn on the card, and the light is on the dice.
  await expect(card.locator('.turn')).toContainText('Réaction');
  // The spotlight moves on the next animation frame, after the card text changes.
  await expect.poll(async () => {
    const light = await page.locator('.quick-tour-spotlight').boundingBox();
    return light ? Math.abs(light.y - before.y) : Infinity;
  }).toBeLessThan(12);
  // Only a real fight makes room for its bar.
  expect((await dice.boundingBox()).y).toBeCloseTo(before.y, 0);
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
  await expect(page.locator('.turn')).toHaveCount(0);

  await openHelp();
  await page.getByRole('button', { name: /^Guide : Monter de niveau/ }).click();
  await card.getByRole('button', { name: 'Suivant' }).click();
  await expect(page.locator('.drawer')).toBeVisible();
  // The panel stays while one reads, and leaves with the guide.
  await card.getByRole('button', { name: 'Suivant' }).click();
  await expect(page.getByRole('dialog', { name: 'Monter de niveau' })).toBeVisible();
  await card.getByRole('button', { name: 'Terminer' }).click();
  await expect(page.locator('.drawer')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Annuler la dernière modification' })).toBeDisabled();
});

test('offers the tour after a first character, once', ANY_SCREEN, async ({ page }) => {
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
