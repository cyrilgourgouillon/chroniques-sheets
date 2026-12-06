import {
  expect, field, openApp, test,
} from './fixtures.js';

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

test('adds, removes, folds and reorders list rows', async ({ page }) => {
  await openApp(page);

  const weapons = page.locator('#section-armes');
  await page.getByRole('button', { name: 'Ajouter une arme' }).click();
  await expect(field(page, 'arme2_nom')).toBeVisible();
  await page.getByRole('button', { name: 'Supprimer l\'arme 2' }).click();
  await expect(field(page, 'arme2_nom')).toHaveCount(0);

  await weapons.getByRole('button', { name: 'Tout replier' }).click();
  await expect(weapons.getByRole('button', { name: 'Déplier l\'arme 1' })).toBeVisible();
  await expect(weapons.getByText('Total attaque')).toHaveCount(0);
  await weapons.getByRole('button', { name: 'Tout déplier' }).click();
  await expect(weapons.getByText('Total attaque')).toBeVisible();

  await weapons.getByRole('button', { name: 'Modifier l\'ordre' }).click();
  await expect(weapons.getByRole('button', { name: 'Enregistrer' })).toBeVisible();
  await weapons.getByRole('button', { name: 'Annuler' }).click();
});

test('updates money with quick adjustments and keeps direct edits', async ({ page }) => {
  await openApp(page);

  await field(page, 'po').fill('10');
  const group = page.getByRole('group', { name: 'Ajustement rapide des pièces' });
  await group.getByLabel('Quantité').fill('4');
  await group.getByLabel('Pièce').selectOption('pa');
  await group.getByRole('button', { name: 'Ajouter' }).click();
  await expect(field(page, 'pa')).toHaveValue('4');

  await group.getByRole('button', { name: 'Retirer' }).click();
  await expect(field(page, 'pa')).toHaveValue('0');

  await page.reload();
  await expect(field(page, 'po')).toHaveValue('10');
});
