import {
  expect, field, openApp, test,
} from './fixtures.js';

test('opens the combat summary and returns to the editable sheet', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Résumé' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-view', 'combat-summary');
  await expect(page.getByRole('button', { name: 'Retour à la fiche' })).toBeVisible();
  await expect(page.getByText('Kaela', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Retour à la fiche' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-view', 'sheet');
});

test('changes weapon stats and updates attack and damage totals', async ({ page }) => {
  await openApp(page);

  await page.locator('#section-armes select.characteristic-select').selectOption('force');
  await page.locator('#section-armes').getByRole('checkbox', { name: 'Maîtrisé' }).check();
  await field(page, 'arme1_bonus').fill('1');
  await field(page, 'arme1_bonus_degats').fill('2');
  await field(page, 'arme1_degats_de').fill('1d10');
  await field(page, 'arme1_type_degats').fill('tranchant');

  const weapon = page.locator('#section-armes .weapon-total');
  await expect(weapon.filter({ hasText: 'Total attaque' })).toContainText('+7');
  await expect(weapon.filter({ hasText: 'Total dégâts' })).toContainText('1d10+5');
});

test('filters spells by name, level and flags', async ({ page }) => {
  await openApp(page);

  await page.locator('#section-sorts .spell-flags').getByRole('checkbox', { name: 'Rituel' }).check();
  await page.getByRole('button', { name: 'Ajouter un sort' }).click();
  await field(page, 'sort2_nom').fill('Trait de feu');
  await field(page, 'sort2_niveau').fill('0');

  const filters = page.getByRole('group', { name: 'Filtres de sorts' });
  await filters.getByLabel('Rechercher').fill('trait');
  await expect(field(page, 'sort2_nom')).toBeVisible();
  await expect(field(page, 'sort1_nom')).toHaveCount(0);

  await filters.getByLabel('Rechercher').fill('');
  await filters.getByLabel('Niveau').selectOption('cantrip');
  await expect(field(page, 'sort2_nom')).toBeVisible();
  await expect(field(page, 'sort1_nom')).toHaveCount(0);

  await filters.getByLabel('Niveau').selectOption('all');
  await filters.getByRole('checkbox', { name: 'Rituel' }).check();
  await expect(field(page, 'sort1_nom')).toBeVisible();
  await expect(field(page, 'sort2_nom')).toHaveCount(0);
});

test('manages spell slots with pact magic and overrides', async ({ page }) => {
  await openApp(page);

  await page.getByLabel('Nombre d’emplacements de sorts de niveau 1').fill('3');
  await expect(page.locator('.slot-row').first()).toContainText('Dépensés : 1/3');
  await page.getByRole('button', { name: 'Défaut' }).click();
  await expect(page.locator('.slot-row').first()).toContainText('Dépensés : 1/4');

  await page.getByRole('checkbox', { name: 'Utiliser la magie de pacte' }).check();
  await expect(page.locator('#section-emplacements_sorts')).toContainText('Magie de pacte');

  await page.getByRole('button', { name: /Repos court/ }).click();
  await page.getByRole('button', { name: 'Confirmer le repos' }).click();
  await expect(page.locator('.slot-row').filter({ hasText: 'Niveau 3' }).first()).toContainText('Dépensés : 0/2');
});
