import {
  expect, field, openApp, test,
} from './fixtures.js';

test('rolls a mix of dice with shaped results and rejects invalid expressions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await page.getByRole('button', { name: 'Lancer de dés' }).click();
  const diceDialog = page.getByRole('dialog', { name: 'Lancer de dés' });
  const expression = diceDialog.getByRole('textbox', { name: 'Jet personnalisé' });
  const roll = diceDialog.getByRole('button', { name: 'Lancer', exact: true });

  await expect(roll).toBeDisabled();
  await expression.fill('12d6+9d8');
  await expect(roll).toBeDisabled();
  await expect(expression).toHaveAccessibleDescription('Maximum 20 dés par jet.');
  await expression.fill('2d6+d8+d20+3');
  await expect(roll).toBeEnabled();
  await roll.click();
  const result = diceDialog.locator('.dice-last');
  await expect(result.locator('.roll-label')).toHaveText('2d6+d8+d20+3');
  await expect(result.locator('.roll-modifier')).toHaveText('+3');
  await expect(result.locator('.roll-die.die-d6')).toHaveCount(2);
  await expect(result.locator('.roll-die.die-d8')).toHaveCount(1);
  const d20 = result.locator('.roll-die.die-d20');
  await expect(d20).toBeVisible();
  await expect(d20).toHaveCSS('clip-path', 'polygon(50% 0px, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)');
  await expect(page.locator('.dice-flash')).toHaveCount(0);
  const dice = await result.locator('.roll-die').allInnerTexts();
  expect(dice).toHaveLength(4);
  const values = dice.map(Number);
  values.forEach((value, index) => {
    expect(value).toBeGreaterThanOrEqual(1);
    expect(value).toBeLessThanOrEqual([6, 6, 8, 20][index]);
  });
  await expect(result.locator('.roll-total')).toHaveText(String(values.reduce((sum, value) => sum + value, 3)));
});

test('rerolls the same dice and clears the tray history', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  const launcher = page.getByRole('button', { name: 'Lancer de dés' });
  await launcher.click();
  const tray = page.getByRole('dialog', { name: 'Lancer de dés' });
  const result = tray.locator('.dice-last');
  const history = tray.locator('.dice-log');

  await page.evaluate(() => { Math.random = () => 0.999; });
  await tray.getByRole('button', { name: 'Lancer un d20' }).click();
  await expect(result).toContainText('Critique');
  await expect(tray.getByRole('status')).toContainText('1d20 : 20');
  await page.evaluate(() => { Math.random = () => 0; });
  await tray.getByRole('button', { name: 'Relancer', exact: true }).click();
  await expect(result).toContainText('Échec critique');
  await expect(tray.getByRole('status')).toContainText('1d20 : 1');

  const disclosure = history.locator('summary');
  await disclosure.click();
  await expect(history.getByRole('listitem')).toHaveCount(2);
  await history.getByRole('button', { name: 'Effacer l’historique' }).click();
  await expect(disclosure).toBeFocused();
  await expect(disclosure).toContainText('0');
  await expect(tray.getByText('Choisissez un dé pour lancer.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tray).toHaveCount(0);
  await expect(launcher).toBeFocused();
});

test('shows confetti for a natural 20 and a monochrome backdrop for a natural 1 from the sheet', async ({ page }) => {
  await openApp(page);
  const check = page.getByRole('button', { name: /Force.*Sauvegarde/ });
  const flash = page.locator('.dice-flash');

  await page.evaluate(() => { Math.random = () => 0.999; });
  await check.click();
  await expect(flash).toHaveAttribute('data-critique', 'reussite');
  await expect(flash.locator('.roll-die')).toHaveText('20');
  await expect(page.locator('.dice-confetti')).toHaveCSS('z-index', '115');
  await expect(page.locator('.dice-backdrop[data-critique="reussite"]')).toBeVisible();
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'test-results/critical-success.png' });
  await expect(flash).toHaveCount(0);

  await page.evaluate(() => { Math.random = () => 0; });
  await check.click();
  await expect(flash).toHaveAttribute('data-critique', 'echec');
  await expect(flash.locator('.roll-die')).toHaveText('1');
  await expect(page.locator('.dice-backdrop[data-critique="echec"]')).toHaveCSS(
    'backdrop-filter',
    'grayscale(1) brightness(0.35)',
  );
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'test-results/critical-failure.png' });
});

test('chooses advantage and disadvantage from a check die context menu', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await page.getByRole('button', { name: 'Lancer de dés' }).click();
  const diceDialog = page.getByRole('dialog', { name: 'Lancer de dés' });
  await expect(diceDialog.locator('.dice-modes')).toHaveCount(0);
  await page.keyboard.press('Escape');

  const forceCheck = page.getByRole('button', { name: /Force.*Sauvegarde/ });
  const modeMenu = page.getByRole('menu', { name: /Choisir le mode pour/ });
  const flash = page.locator('.dice-flash');
  await page.evaluate(() => { Math.random = () => 0.5; });
  await forceCheck.click();
  await expect(flash.locator('.roll-die')).toHaveCount(1);
  await expect(flash).toHaveCount(0);

  await page.evaluate(() => {
    window.__diceRandomValues = [0, 0.999];
    window.__diceRandomIndex = 0;
    Math.random = () => window.__diceRandomValues[window.__diceRandomIndex++];
  });
  await forceCheck.click({ button: 'right' });
  await expect(modeMenu.getByRole('menuitem')).toHaveCount(3);
  await modeMenu.getByRole('menuitem', { name: 'Avantage', exact: true }).click();
  await expect(flash.locator('.roll-die')).toHaveCount(2);
  await expect(flash.locator('.roll-die.dropped')).toHaveText('1');
  await expect(flash.locator('.roll-die:not(.dropped)')).toHaveText('20');
  await expect(flash).toHaveCount(0);

  await page.evaluate(() => {
    window.__diceRandomValues = [0.999, 0];
    window.__diceRandomIndex = 0;
  });
  await forceCheck.click({ button: 'right' });
  await modeMenu.getByRole('menuitem', { name: 'Désavantage', exact: true }).click();
  await expect(flash.locator('.roll-die.dropped')).toHaveText('20');
  await expect(flash.locator('.roll-die:not(.dropped)')).toHaveText('1');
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

  await page.setViewportSize({ width: 320, height: 640 });
  await page.getByRole('button', { name: 'Lancer de dés' }).click();
  const tray = page.getByRole('dialog', { name: 'Lancer de dés' });
  await tray.getByRole('button', { name: 'Fermer le lanceur de dés' }).click();
  await expect(tray).toHaveCount(0);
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

test('rolls initiative with the sheet modifier from the quick reference', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await field(page, 'initiative').fill('+5');
  await page.getByRole('button', { name: /Carac\. & comp\./ }).click();
  const reference = page.getByRole('dialog', { name: /Caractéristiques & Compétences/ });
  await expect(reference.getByText('+5', { exact: true })).toBeVisible();

  await page.evaluate(() => { Math.random = () => 0.5; });
  await reference.getByRole('button', { name: 'Lancer Initiative (normal)' }).click();
  await expect(page.locator('.dice-flash').getByRole('status')).toHaveText('Initiative : 16');
  await expect(reference).toBeVisible();
});

test('keeps a tool tooltip above the open quick reference', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Hover requires a mouse');
  await openApp(page);
  const launcher = page.getByRole('button', { name: /Carac\. & comp\./ });
  await launcher.click();
  const reference = page.getByRole('dialog', { name: /Caractéristiques & Compétences/ });
  await expect(reference).toBeVisible();
  await launcher.hover();

  await expect.poll(() => launcher.evaluate((button) => getComputedStyle(button, '::after').opacity)).toBe('1');
  const launcherLayer = await launcher.evaluate((button) => Number(getComputedStyle(button).zIndex));
  const referenceLayer = await reference.evaluate((popup) => Number(getComputedStyle(popup).zIndex));
  expect(launcherLayer).toBeGreaterThan(referenceLayer);
});
