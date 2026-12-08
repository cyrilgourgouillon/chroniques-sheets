import {
  expect, field, openApp, readActiveCharacter, test,
} from './fixtures.js';

test('opens the combat summary and returns to the editable sheet', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Résumé' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-view', 'combat-summary');
  await expect(page.getByRole('button', { name: 'Retour à la fiche' })).toBeVisible();
  await expect(page.locator('.combat-summary').getByText('Kaela', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lancer Initiative (normal)', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Retour à la fiche' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-view', 'sheet');
});

test('rolls initiative using Dexterity or the manual modifier on the sheet', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await page.evaluate(() => { Math.random = () => 0.5; });

  const roll = page.getByRole('button', { name: 'Lancer Initiative (normal)', exact: true });
  const result = page.locator('.dice-flash');
  await roll.click();
  await expect(result.locator('.dice-flight[data-sides="20"] canvas')).toBeVisible();
  await expect(result.locator('.dice-flash-total')).toHaveText('13');
  await expect(result.getByRole('status')).toHaveText('Initiative : 13');
  await expect(field(page, 'initiative')).toHaveValue('');
  await expect(result).toHaveCount(0);

  await field(page, 'initiative').fill('-3');
  await roll.click();
  await expect(result.getByRole('status')).toHaveText('Initiative : 8');
});

test('persists combat summary visibility and shows coin balances and appearance text', async ({ page }) => {
  await openApp(page);
  await field(page, 'po').fill('17');
  await page.getByRole('button', { name: "Ouvrir l'apparence du personnage" }).click();
  const description = 'Cape verte\nCicatrice au menton';
  await page.getByRole('dialog', { name: 'Apparence' }).getByRole('textbox').fill(description);
  await page.getByRole('button', { name: 'Fermer l’apparence' }).click();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(page.locator('main')).not.toHaveAttribute('data-toolbar-hidden', 'true');

  await page.getByRole('button', { name: 'Résumé' }).click();
  const summary = page.locator('.combat-summary');
  const stats = summary.locator('.summary-stat-strip');
  const coins = summary.getByRole('heading', { name: 'Pièces', exact: true });
  const appearance = summary.getByRole('heading', { name: 'Apparence', exact: true });
  await expect(stats).toBeVisible();
  await expect(coins).toHaveCount(0);
  await expect(appearance).toHaveCount(0);

  await page.getByRole('button', { name: 'Paramètres' }).click();
  const dialog = page.getByRole('dialog', { name: 'Paramètres de la fiche' });
  const layout = dialog.getByRole('region', { name: 'Disposition du résumé de combat' });
  const defaultCards = await summary.locator('.summary-card h3').allTextContents();
  expect(defaultCards).toHaveLength(7);
  for (const name of ['Statistiques de combat', ...defaultCards]) {
    await layout.getByRole('checkbox', { name, exact: true }).uncheck();
  }
  await layout.getByRole('checkbox', { name: 'Pièces', exact: true }).check();
  await layout.getByRole('checkbox', { name: 'Apparence', exact: true }).check();
  await dialog.getByRole('button', { name: 'Terminé' }).click();

  await page.reload();
  await expect(summary).toBeVisible();
  await expect(summary.locator('.summary-card h3')).toHaveText(['Apparence', 'Pièces']);
  await expect(stats).toHaveCount(0);
  await expect(coins.locator('..').getByText('17', { exact: true })).toBeVisible();
  const appearanceText = appearance.locator('..').locator('p');
  await expect(appearanceText).toBeVisible();
  expect(await appearanceText.textContent()).toBe(description);

  await page.getByRole('button', { name: 'Paramètres' }).click();
  await layout.getByRole('checkbox', { name: 'Attaques', exact: true }).check();
  await layout.getByRole('checkbox', { name: 'Pièces', exact: true }).uncheck();
  await dialog.getByRole('button', { name: 'Terminé' }).click();
  await expect(summary.locator('.summary-card h3')).toHaveText(['Apparence', 'Attaques']);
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

test('keeps weapon dice and type independent when editing a legacy weapon', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => {
    localStorage.removeItem('perso_characters');
    localStorage.setItem('perso_sheet', JSON.stringify({
      nom_personnage: 'Kaela',
      arme1_nom: 'Hache',
      arme1_degats: '1d12 tranchant',
    }));
  });
  await page.reload();

  const dice = field(page, 'arme1_degats_de');
  const type = field(page, 'arme1_type_degats');
  await expect(dice).toHaveValue('1d12');
  await expect(type).toHaveValue('tranchant');
  await dice.evaluate((input) => {
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  });
  await dice.pressSequentially(' + 4d4');
  await expect(dice).toHaveValue('1d12 + 4d4');
  await expect(type).toHaveValue('tranchant');

  await type.fill('');
  await type.pressSequentially('feu d6');
  await expect(type).toHaveValue('feu d6');
  await expect(dice).toHaveValue('1d12 + 4d4');
  const weapon = page.locator('.weapon-content').filter({ has: dice });
  await expect(weapon.locator('.weapon-damage-total strong')).toHaveText('1d12+4d4');
  await expect.poll(() => readActiveCharacter(page).then((data) => data.arme1_type_degats)).toBe('feu d6');

  await page.reload();
  await expect(dice).toHaveValue('1d12 + 4d4');
  await expect(type).toHaveValue('feu d6');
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
