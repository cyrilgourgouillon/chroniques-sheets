import {
  expect, field, openApp, test,
} from './fixtures.js';
import { runCommand, searchQuery } from './helpers/commands.js';

test('opens with a compact starter state and selectable shortcuts', async ({ page }) => {
  await openApp(page);
  const search = await searchQuery(page, '');
  const palette = page.getByRole('dialog', { name: 'Rechercher dans la fiche' });
  await expect(search).toHaveAttribute('placeholder', 'Sort, objet, compétence…');
  await expect(search).toBeFocused();
  const syntax = palette.getByRole('button', { name: 'Voir la syntaxe' });
  await expect(syntax).toHaveAttribute('aria-expanded', 'false');
  await syntax.click();
  await expect(palette.getByText('Recherche en texte libre')).toBeVisible();
  await palette.getByRole('button', { name: 'Masquer la syntaxe' }).click();

  for (const [label, prefix] of [['Lancer un jet', '>t:'], ['Accéder à une section', '>g:'], ['Ajouter un élément', '>a:']]) {
    await palette.getByRole('button', { name: label, exact: true }).click();
    await expect(search).toHaveValue(prefix);
    await expect(search).toBeFocused();
    await expect(palette.getByRole('option').first()).toBeVisible();
    await search.fill('');
  }

  await palette.getByRole('button', { name: 'Commandes rapides' }).click();
  await expect(search).toHaveValue('>');
  await expect(search).toBeFocused();
  await palette.getByRole('option', { name: /Ouvrir un outil/ }).click();
  await expect(search).toHaveValue('>o:');
  await expect(search).toBeFocused();
});

test('completes a command prefix from the keyboard before executing an action', async ({ page }) => {
  await openApp(page);
  const search = await searchQuery(page, '>');
  const palette = page.getByRole('dialog', { name: 'Rechercher dans la fiche' });
  await expect(palette.getByRole('option')).toHaveCount(5);
  await search.press('ArrowDown');
  await search.press('Enter');
  await expect(palette).toBeVisible();
  await expect(search).toHaveValue('>a:');

  await search.fill('>T');
  await expect(palette.getByRole('option')).toHaveCount(1);
  await search.press('Enter');
  await expect(search).toHaveValue('>t:');
  await expect(search).toBeFocused();
  await search.press('Escape');
  await expect(palette).toBeHidden();
});

test('routes a quick command to the requested tool', async ({ page }) => {
  await openApp(page);
  await searchQuery(page, '>o:référence');
  await expect(page.getByRole('option', { name: /Ouvrir le rappel rapide/ })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: /Caractéristiques & Compétences/ })).toBeVisible();
  await expect(page.locator('.quick-ability-card[data-ability="force"]')).toContainText('16');
});

test('rolls a skill, a saving throw and a custom expression from quick commands', async ({ page }) => {
  await openApp(page);

  await runCommand(page, '>t:acrobaties');
  const flash = page.locator('.dice-flash');
  await expect(flash).toContainText('Acrobaties');
  await expect(flash.locator('.dice-flight canvas[data-dice-count="1"]')).toBeVisible();
  await expect(flash.getByRole('status')).toContainText(/^Acrobaties : \d+/);

  await runCommand(page, '>t:dextérité');
  await expect(flash).toContainText('Dextérité · Sauvegarde');
  await expect(flash.getByRole('status')).toContainText(/^Dextérité · Sauvegarde : \d+/);

  await runCommand(page, '>t:2d6+1d8+3');
  await expect(flash.locator('.dice-flight canvas[data-dice-count="3"]')).toBeVisible();
  await expect(page.locator('.dice-backdrop')).toBeVisible();
  await expect(flash).toContainText('2d6+1d8+3');
  await expect(flash.locator('.dice-flash-total')).toBeVisible();
  await expect(flash.getByRole('status')).toContainText(/^2d6\+1d8\+3 : \d+/);
});

test('adds inventory stock and coins through quick commands', async ({ page }) => {
  await openApp(page);

  await runCommand(page, '>a:équipement potion de soin 3');
  const potionRow = page.locator('.inventory-row').filter({ has: page.locator('[data-field="inventaire1_nom"]') });
  await expect(potionRow.locator('output')).toHaveText('5');

  await runCommand(page, '>a:pièces 12 PA');
  await expect(field(page, 'pa')).toHaveValue('12');
});

test('removes inventory stock and coins through quick commands', async ({ page }) => {
  await openApp(page);
  const potionRow = page.locator('.inventory-row').filter({ has: page.locator('[data-field="inventaire1_nom"]') });

  await runCommand(page, '>r:équipement potion de soin 1');
  await expect(potionRow.locator('output')).toHaveText('1');

  await runCommand(page, '>a:pièces 5 po');
  await expect(field(page, 'po')).toHaveValue('5');
  await runCommand(page, '>r:pièces 1 po');
  await expect(field(page, 'po')).toHaveValue('4');

  // The action refuses to remove more than the available stock.
  await runCommand(page, '>r:équipement potion de soin 9');
  await expect(potionRow.locator('output')).toHaveText('1');
  await expect(field(page, 'inventaire1_nom')).toHaveValue('Potion de soin');
});

test('adds a new row through quick search and focuses it without relying on button labels', async ({ page }) => {
  await openApp(page);
  await runCommand(page, '>a:équipement Potion de vitesse 3');

  await expect(field(page, 'inventaire2_nom')).toHaveValue('Potion de vitesse');
  await expect(field(page, 'inventaire2_nom')).toBeFocused();
  const row = page.locator('.inventory-row').filter({ has: page.locator('[data-field="inventaire2_nom"]') });
  await expect(row.locator('output')).toHaveText('3');
});

test('navigates to a section with a quick command', async ({ page }) => {
  await openApp(page);
  await runCommand(page, '>g:quêtes');
  await expect(page.locator('#section-quetes')).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'Journal de Quêtes' })).toBeVisible();
  await expect(page.locator('#section-quetes')).toBeFocused();

  await runCommand(page, '> sorts');
  await expect(page.locator('#section-sorts')).toBeInViewport();
  await expect(page.locator('#section-sorts')).toBeFocused();
});

test('searches the sheet and scopes results to a section', async ({ page }) => {
  await openApp(page);

  const search = await searchQuery(page, 'épée');
  await expect(page.getByRole('option', { name: /Épée longue/ })).toBeVisible();
  await search.press('Enter');
  await expect(field(page, 'arme1_nom')).toBeFocused();

  const scoped = await searchQuery(page, 'sort: bouclier');
  await expect(scoped).toHaveValue('sort: bouclier');
  await expect(page.getByRole('option', { name: /Bouclier/ })).toBeVisible();
  await expect(page.getByRole('option', { name: /Épée longue/ })).toHaveCount(0);
});

test('opens the AideDD search for a named entry', async ({ page }) => {
  await openApp(page);
  const link = page.getByRole('link', { name: 'Rechercher « Épée longue » sur AideDD' });
  await expect(link).toHaveAttribute('href', 'https://www.aidedd.org/search/?q=%C3%89p%C3%A9e+longue');
  await expect(link).toHaveAttribute('target', '_blank');
});

test('uses English search copy and accepts English commands after switching languages', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Paramètres' }).click();
  const settings = page.getByRole('dialog', { name: 'Paramètres de la fiche' });
  await settings.getByRole('combobox', { name: /^Langue/ }).selectOption('en');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  const searchName = 'Search and quick commands';
  await page.getByRole('button', { name: searchName }).click();
  const search = page.getByRole('combobox', { name: searchName });
  await search.fill('strength');
  await expect(page.getByRole('option', { name: /Strength.*Saving throw/ })).toBeVisible();

  await search.fill('>a: coins 10 gp');
  await expect(page.getByRole('option', { name: /Add coins.*coin 10 gp/ })).toBeVisible();
  await search.press('Enter');
  await expect(field(page, 'po')).toHaveValue('10');
});
