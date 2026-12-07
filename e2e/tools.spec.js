import {
  expect, field, openApp, test,
} from './fixtures.js';

test('rolls a mix of dice with shaped results and rejects invalid expressions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await page.getByRole('button', { name: 'Lancer de dés' }).click();
  const diceDialog = page.getByRole('dialog', { name: 'Lancer de dés' });
  const expression = diceDialog.getByRole('textbox', { name: 'Lancer une expression de dés' });
  const roll = diceDialog.getByRole('button', { name: 'Lancer', exact: true });

  await expect(roll).toBeDisabled();
  await expression.fill('12d6+9d8');
  await expect(roll).toBeDisabled();
  await expression.fill('2d6+d8+d20+3');
  await expect(roll).toBeEnabled();
  await roll.click();
  const result = diceDialog.locator('.dice-last');
  await expect(result.locator('.roll-label')).toHaveText('2d6+d8+d20+3');
  await expect(result.locator('.roll-modifier')).toHaveText('+3');
  await expect(result.locator('.roll-die.die-d6')).toHaveCount(2);
  await expect(result.locator('.roll-die.die-d8')).toHaveCount(1);
  const flashDie = page.locator('.dice-flash .roll-die.die-d20');
  await expect(flashDie).toBeVisible();
  await expect(flashDie).toHaveCSS('clip-path', 'polygon(50% 0px, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)');
  const dice = await result.locator('.roll-die').allInnerTexts();
  expect(dice).toHaveLength(4);
  const values = dice.map(Number);
  values.forEach((value, index) => {
    expect(value).toBeGreaterThanOrEqual(1);
    expect(value).toBeLessThanOrEqual([6, 6, 8, 20][index]);
  });
  await expect(result.locator('.roll-total')).toHaveText(String(values.reduce((sum, value) => sum + value, 3)));
});

test('uses keyboard shortcuts and keeps mobile content within the viewport', async ({ page }, testInfo) => {
  await openApp(page);

  if (testInfo.project.name === 'chromium-desktop') {
    await page.keyboard.press('d');
    await expect(page.getByRole('dialog', { name: 'Lancer de dés' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Lancer de dés' })).toHaveCount(0);
    await page.keyboard.press('?');
    await expect(page.getByRole('dialog', { name: 'Raccourcis clavier' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Raccourcis clavier' })).toHaveCount(0);
  }

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
});

test('shows navigation and quick reference and can fold and unfold sections', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Sections' }).click();
  const navigation = page.getByRole('dialog', { name: 'Navigation' });
  await expect(navigation.getByRole('link', { name: /Armes/ })).toBeVisible();
  await navigation.getByRole('button', { name: 'Tout replier' }).click();
  await navigation.getByRole('button', { name: 'Tout déplier' }).click();
  await page.getByRole('button', { name: 'Fermer la navigation' }).click();

  await page.getByRole('button', { name: /Carac\. & comp\./ }).click();
  await expect(page.getByRole('dialog', { name: /Caractéristiques & Compétences/ })).toContainText('+3');
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');
});

test('opens the character appearance editor', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: "Ouvrir l'apparence du personnage" }).click();
  const appearance = page.getByRole('dialog', { name: 'Apparence' });
  await expect(appearance).toBeVisible();
  await expect(appearance.getByRole('region', { name: 'Atelier d’avatar' })).toBeVisible();
  await appearance.getByRole('button', { name: 'Fermer l’apparence' }).click();
  await expect(appearance).toHaveCount(0);
});
