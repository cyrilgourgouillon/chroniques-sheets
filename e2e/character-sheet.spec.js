import {
  expect, field, openApp, test,
} from './fixtures.js';

test('edits identity and abilities, calculates derived values, and restores after reload', async ({ page }) => {
  await openApp(page);

  await expect(page.locator('.stat-card[data-ability="force"] .stat-mod')).toHaveText('+3');
  await expect(page.locator('[data-skill="perception"] .skill-bonus')).toHaveText('+4');
  await expect(field(page, 'initiative')).toHaveAttribute('placeholder', '+2');

  await field(page, 'nom_personnage').fill('Kaela des Brumes');
  await field(page, 'force').fill('18');
  await expect(page.locator('.stat-card[data-ability="force"] .stat-mod')).toHaveText('+4');
  await expect(page.locator('.stat-card[data-ability="force"] .save-item input[type="checkbox"]')).toBeChecked();

  await page.reload();
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela des Brumes');
  await expect(field(page, 'force')).toHaveValue('18');
});

test('edits the main lists and persists their rows', async ({ page }) => {
  await openApp(page);

  await field(page, 'arme1_nom').fill('Marteau de guerre');
  await field(page, 'arme1_degats_de').fill('1d10');
  await field(page, 'sort1_nom').fill('Projectile magique');
  await field(page, 'inventaire1_nom').fill('Potion supérieure');
  const inventoryRow = page.getByRole('table', { name: 'Inventaire' }).getByRole('row').nth(1);
  await inventoryRow.getByRole('button', { name: 'Augmenter la quantité de Potion supérieure' }).click();
  await inventoryRow.getByRole('button', { name: 'Augmenter la quantité de Potion supérieure' }).click();
  await expect(inventoryRow.locator('output')).toHaveText('4');
  await field(page, 'quete1_titre').fill('Défendre le village');
  const questCard = field(page, 'quete1_titre').locator('xpath=ancestor::article[contains(@class, "quest-card")]');
  await questCard.locator('select').selectOption('terminee');

  await page.getByRole('button', { name: 'Ajouter une arme' }).click();
  await field(page, 'arme2_nom').fill('Arc long');
  await page.getByRole('button', { name: 'Ajouter un objet' }).click();
  await field(page, 'inventaire2_nom').fill('Corde');

  await page.reload();
  await expect(field(page, 'arme1_nom')).toHaveValue('Marteau de guerre');
  await expect(field(page, 'arme2_nom')).toHaveValue('Arc long');
  await expect(field(page, 'sort1_nom')).toHaveValue('Projectile magique');
  await expect(field(page, 'inventaire2_nom')).toHaveValue('Corde');
  await expect(page.getByRole('table', { name: 'Inventaire' }).getByRole('row').nth(1).locator('output')).toHaveText('4');
  await expect(field(page, 'quete1_titre').locator('xpath=ancestor::article[contains(@class, "quest-card")]')).toHaveAttribute('data-statut', 'terminee');
});

test('adjusts hit points and confirms a long rest', async ({ page }) => {
  await openApp(page);

  await page.getByLabel('Quantité', { exact: true }).first().fill('8');
  await page.getByRole('button', { name: 'Appliquer des dégâts' }).click();
  await expect(field(page, 'points_vie_temp')).toHaveValue('0');
  await expect(field(page, 'points_vie_actuel')).toHaveValue('17');

  await page.getByRole('button', { name: /Repos long/ }).click();
  const restDialog = page.getByRole('dialog', { name: /Repos long/ });
  await expect(restDialog).toBeVisible();
  await restDialog.getByRole('button', { name: 'Annuler' }).click();
  await expect(field(page, 'points_vie_actuel')).toHaveValue('17');

  await page.getByRole('button', { name: /Repos long/ }).click();
  await page.getByRole('button', { name: 'Confirmer le repos' }).click();
  await expect(field(page, 'points_vie_actuel')).toHaveValue('42');
  await expect(field(page, 'points_vie_temp')).toHaveValue('');
  await expect(field(page, 'des_vie')).toHaveValue('5');
  await expect(page.locator('#section-capacites .capacite-used input[type="checkbox"]').first()).not.toBeChecked();
  await expect(page.getByLabel('Emplacement de sort niveau 1').first()).not.toBeChecked();
});

test('confirms a short rest and restores only short-rest resources', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: /Repos court/ }).click();
  const restDialog = page.getByRole('dialog', { name: /Repos court/ });
  await expect(restDialog).toContainText('Second souffle');
  await restDialog.getByRole('button', { name: 'Confirmer le repos' }).click();

  await expect(page.getByRole('checkbox', { name: 'Succès 1' })).not.toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Échecs 1' })).not.toBeChecked();
  await expect(page.locator('#section-capacites .capacite-used input[type="checkbox"]').first()).not.toBeChecked();
  await expect(page.getByLabel('Emplacement de sort niveau 1').first()).toBeChecked();
  await expect(field(page, 'points_vie_actuel')).toHaveValue('20');
});

test('opens the combat summary and returns to the editable sheet', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Résumé' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-view', 'combat-summary');
  await expect(page.getByRole('button', { name: 'Retour à la fiche' })).toBeVisible();
  await expect(page.getByText('Kaela', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Retour à la fiche' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-view', 'sheet');
});
