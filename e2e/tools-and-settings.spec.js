import {
  expect, field, openApp, test,
} from './fixtures';

test('routes a quick search command to the requested tool', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Rechercher et commandes rapides' }).click();
  const search = page.getByRole('combobox', { name: 'Rechercher et commandes rapides' });
  await search.fill('>o:référence');
  await expect(page.getByRole('option', { name: /Ouvrir le rappel rapide/ })).toBeVisible();
  await search.press('Enter');
  await expect(page.getByRole('dialog', { name: /Caractéristiques & Compétences/ })).toBeVisible();
  await expect(page.locator('.quick-ability-card[data-ability="force"]')).toContainText('16');
});

test('rolls a valid dice expression and rejects an empty one', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Lancer de dés' }).click();
  const diceDialog = page.getByRole('dialog', { name: 'Lancer de dés' });
  const expression = diceDialog.getByRole('textbox', { name: 'Lancer une expression de dés' });
  const roll = diceDialog.getByRole('button', { name: 'Lancer', exact: true });

  await expect(roll).toBeDisabled();
  await expression.fill('2d6+3');
  await expect(roll).toBeEnabled();
  await roll.click();
  const result = diceDialog.locator('.dice-last');
  await expect(result).toContainText('2d6+3');
  await expect(result.locator('.roll-label')).toHaveText('2d6+3');
  await expect(result.locator('.roll-modifier')).toHaveText('+3');
  const dice = await result.locator('.roll-die').allInnerTexts();
  expect(dice).toHaveLength(2);
  const values = dice.map(Number);
  values.forEach((value) => expect(value).toBeGreaterThanOrEqual(1));
  values.forEach((value) => expect(value).toBeLessThanOrEqual(6));
  await expect(result.locator('.roll-total')).toHaveText(String(values[0] + values[1] + 3));
});

test('changes the theme and reduced-motion preference and keeps them after reload', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Paramètres' }).click();
  const dialog = page.getByRole('dialog', { name: 'Paramètres de la fiche' });

  await dialog.getByLabel('Apparence de la fiche').selectOption('wizard');
  await dialog.getByLabel('Réduire les animations').check();
  await dialog.getByRole('button', { name: 'Terminé' }).click();

  await expect(page.locator('main')).toHaveAttribute('data-theme', 'wizard');
  await expect(page.locator('html')).toHaveAttribute('data-reduce-motion', 'true');
  await page.reload();
  await expect(page.locator('main')).toHaveAttribute('data-theme', 'wizard');
  await expect(page.locator('html')).toHaveAttribute('data-reduce-motion', 'true');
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

test('hides and restores a section from the layout settings', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Paramètres' }).click();
  const dialog = page.getByRole('dialog', { name: 'Paramètres de la fiche' });
  await dialog.getByRole('button', { name: 'Masquer Armes' }).click();
  await dialog.getByRole('button', { name: 'Terminé' }).click();
  await expect(page.locator('#section-armes')).toHaveCount(0);

  await page.getByRole('button', { name: 'Paramètres' }).click();
  await page.getByRole('button', { name: 'Ajouter Armes sur une colonne à gauche' }).click();
  await page.getByRole('button', { name: 'Terminé' }).click();
  await expect(page.locator('#section-armes')).toBeVisible();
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
