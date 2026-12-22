import {
  clickSheetTool, clickToolbarAction, expect, field, openApp, readActiveCharacter, revealToolbarActions, test,
} from './fixtures.js';
import { runCommand, searchQuery } from './helpers/commands.js';

const palette = (page) => page.getByRole('dialog', { name: 'Que voulez-vous faire ?' });
const results = (page) => palette(page).getByRole('grid', { name: 'Actions possibles' });
const status = (page) => page.locator('.dice-flash').getByRole('status');
const toast = (page) => page.locator('#save-status');

test('opens on suggestions and examples to try', async ({ page }) => {
  await openApp(page);
  const search = await searchQuery(page, '');
  await expect(search).toBeFocused();
  await expect(results(page).getByRole('row').first()).toContainText('Épée longue');
  await expect(results(page).getByRole('row', { name: /Initiative/ })).toBeVisible();

  await palette(page).getByRole('button', { name: /Retire 12 PV/ }).click();
  await expect(search).toHaveValue('-12');
  await expect(search).toBeFocused();
  await expect(results(page).getByRole('row').first()).toContainText('Perdre 12 PV');
  await expect(results(page).getByRole('row').first()).toContainText('20 → 13 · temporaires 5 → 0');
  await search.press('Escape');
  await expect(palette(page)).toBeHidden();
  await expect(field(page, 'points_vie_actuel')).toHaveValue('20');
});

test('finds a weapon and rolls any of its actions from the keyboard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await page.evaluate(() => { Math.random = () => 0.5; });
  const search = await searchQuery(page, 'épé');
  const row = results(page).getByRole('row').first();
  await expect(row).toHaveAttribute('aria-selected', 'true');
  await expect(row.getByRole('gridcell')).toHaveText([/Épée longue.*Attaquer \+0/, 'Dégâts 1d8', 'Les deux', 'Voir']);
  await search.press('Enter');
  await expect(palette(page)).toBeHidden();
  await expect(status(page)).toHaveText('Épée longue · attaque : 11');
  await page.keyboard.press('Enter');

  await searchQuery(page, 'épé');
  await search.press('ArrowRight');
  await expect(row.getByRole('gridcell', { name: 'Dégâts 1d8' })).toHaveAttribute('data-chosen', 'true');
  await search.press('Enter');
  await expect(status(page)).toHaveText('Épée longue · dégâts : 5');
  await page.keyboard.press('Enter');

  // What was just done comes back first.
  await searchQuery(page, '');
  await expect(results(page).getByRole('row').first()).toContainText('Dégâts 1d8');
});

test('rolls checks, saves, advantage and free dice', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await page.evaluate(() => { Math.random = () => 0.5; });
  for (const [query, announced] of [
    ['acrobaties', 'Acrobaties : 13'],
    ['sauvegarde force', 'Force · sauvegarde : 17'],
    ['initiative av', 'Initiative : 13'],
    ['2d6+1d8+3', '2d6+1d8+3 : 16'],
  ]) {
    await runCommand(page, query);
    await expect(status(page)).toHaveText(announced);
    await page.keyboard.press('Enter');
  }
  await searchQuery(page, '40d6');
  await expect(palette(page).getByRole('status')).toHaveText('20 dés maximum par lancer.');
});

test('changes hit points, coins, stock and experience with signed numbers, then undoes', async ({ page, isMobile }) => {
  await openApp(page);
  await runCommand(page, '-12');
  await expect(toast(page)).toHaveText('Perdre 12 PV : 20 → 13 · temporaires 5 → 0');
  await expect(field(page, 'points_vie_actuel')).toHaveValue('13');
  await runCommand(page, 'soin 4');
  await expect(field(page, 'points_vie_actuel')).toHaveValue('17');
  await runCommand(page, '+10 po');
  await expect(field(page, 'po')).toHaveValue('10');
  await runCommand(page, '+300 px');
  await expect(field(page, 'px')).toHaveValue('300');
  const stock = page.locator('.inventory-row').filter({ has: page.locator('[data-field="inventaire1_nom"]') }).locator('output');
  await runCommand(page, '-1 potion');
  await expect(stock).toHaveText('1');

  // More than what is left: the reason is shown and nothing runs.
  const search = await searchQuery(page, '-9 potion');
  await expect(results(page).getByRole('row').first()).toContainText('Il n’y en a que 1');
  await search.press('Enter');
  await expect(palette(page)).toBeVisible();
  await expect(stock).toHaveText('1');

  await search.fill('annuler');
  await search.press('Enter');
  await expect(stock).toHaveText('2');
  if (!isMobile) {
    await page.locator('#section-header').focus();
    await page.keyboard.press('Control+z');
    await expect(field(page, 'px')).toHaveValue('');
  }
});

test('keeps the palette open with Shift+Enter to chain changes', async ({ page }) => {
  await openApp(page);
  const search = await searchQuery(page, '+2 po');
  await search.press('Shift+Enter');
  await expect(palette(page)).toBeVisible();
  await expect(search).toHaveValue('');
  await search.fill('+3 pa');
  await search.press('Enter');
  await expect(palette(page)).toBeHidden();
  await expect(field(page, 'po')).toHaveValue('2');
  await expect(field(page, 'pa')).toHaveValue('3');
});

test('adds rows where they belong and focuses them', async ({ page }) => {
  await openApp(page);
  await runCommand(page, '+ sort Boule de feu');
  await expect(field(page, 'sort2_nom')).toHaveValue('Boule de feu');
  await expect(field(page, 'sort2_nom')).toBeFocused();

  await searchQuery(page, '+ potion de vitesse 3');
  await expect(results(page).getByRole('row')).toHaveCount(6);
  await results(page).getByRole('gridcell', { name: /Ajouter un objet : potion de vitesse/ }).click();
  await expect(field(page, 'inventaire2_nom')).toBeFocused();
  const row = page.locator('.inventory-row').filter({ has: page.locator('[data-field="inventaire2_nom"]') });
  await expect(row.locator('output')).toHaveText('3');
});

test('shows a row even in a folded block, and goes to blocks', async ({ page }) => {
  await openApp(page);
  await page.locator('#section-armes').getByRole('button', { name: 'Armes', exact: true }).click();
  await expect(field(page, 'arme1_nom')).toBeHidden();
  await runCommand(page, 'voir épée');
  await expect(field(page, 'arme1_nom')).toBeFocused();

  await runCommand(page, 'quêtes');
  await expect(page.locator('#section-quetes')).toBeFocused();
  await expect(page.locator('#section-quetes')).toBeInViewport();
});

test('lists the commands after > and runs them', async ({ page }) => {
  await openApp(page);
  await searchQuery(page, '>');
  await expect(results(page).getByRole('row', { name: /Repos long/ })).toBeVisible();
  await expect(results(page).getByRole('row', { name: /Épée longue/ })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await runCommand(page, 'thème magicien');
  await expect(page.locator('main')).toHaveAttribute('data-theme', 'wizard');
  await runCommand(page, 'inspiration');
  await expect.poll(() => readActiveCharacter(page).then((data) => data.inspiration)).toBe('true');
  await runCommand(page, 'rappel');
  await expect(page.getByRole('dialog', { name: /Caractéristiques & Compétences/ })).toBeVisible();
});

test('works in the combat summary, and opens the sheet to show a row', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await clickToolbarAction(page, 'Résumé');
  await page.evaluate(() => { Math.random = () => 0.5; });
  await runCommand(page, 'épée');
  await expect(status(page)).toHaveText('Épée longue · attaque : 11');
  await page.keyboard.press('Enter');
  await runCommand(page, 'dégâts 6');
  await expect(page.locator('.summary-hit-points')).toContainText('19 / 42');
  await runCommand(page, '+ Grenade 2');
  await expect(toast(page)).toHaveText('Grenade ajouté');
  await expect(page.locator('main')).toHaveAttribute('data-view', 'combat-summary');
  await runCommand(page, 'repos court');
  const rest = page.getByRole('dialog', { name: /Repos court/ });
  await expect(rest).toBeVisible();
  await rest.getByRole('button', { name: 'Annuler' }).click();

  await runCommand(page, 'voir bouclier');
  await expect(page.locator('main')).toHaveAttribute('data-view', 'sheet');
  await expect(field(page, 'sort1_nom')).toBeFocused();
  await expect(rest).toBeHidden();
});

test('uses the keyboard everywhere', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones have no keys to press');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await page.keyboard.press('Control+k');
  await expect(palette(page)).toBeVisible();
  await page.keyboard.press('Control+k');
  await expect(palette(page)).toBeHidden();
  await page.keyboard.press('/');
  await expect(palette(page).getByRole('combobox')).toHaveValue('');
  await page.keyboard.press('Escape');

  await page.keyboard.press('r');
  await expect(page.locator('main')).toHaveAttribute('data-view', 'combat-summary');
  await page.evaluate(() => { Math.random = () => 0.5; });
  await page.keyboard.press('v');
  await expect(page.getByRole('radio', { name: 'Avantage', exact: true })).toBeChecked();
  await page.keyboard.press('1');
  await expect(status(page)).toHaveText('Épée longue · attaque : 11');
  await expect(page.getByRole('radio', { name: 'Normal', exact: true })).toBeChecked();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Shift+Digit1');
  await expect(status(page)).toHaveText('Épée longue · attaque : 11, Épée longue · dégâts : 5');
  await page.keyboard.press('Enter');
  await page.keyboard.press('r');
  await expect(page.locator('main')).toHaveAttribute('data-view', 'sheet');

  // A key typed in a field stays there.
  const name = field(page, 'nom_personnage');
  await name.selectText();
  await name.press('ArrowRight');
  await page.keyboard.type('rb');
  await expect(name).toHaveValue('Kaelarb');
  await expect(page.locator('main')).toHaveAttribute('data-view', 'sheet');
});

test('explains what can be typed, with examples to try', async ({ page }) => {
  await openApp(page);
  await clickSheetTool(page, 'Afficher les raccourcis clavier');
  const help = page.getByRole('dialog', { name: 'Raccourcis et commandes' });
  await help.getByRole('button', { name: 'Essayer « +8 pv » : Rend 8 PV' }).click();
  await expect(help).toBeHidden();
  await expect(palette(page).getByRole('combobox')).toHaveValue('+8 pv');
  await expect(results(page).getByRole('row').first()).toContainText('Récupérer 8 PV');
});

test('switches character from the palette', async ({ page }) => {
  await openApp(page);
  await revealToolbarActions(page);
  await page.locator('#roster-launcher').click();
  const roster = page.locator('#character-roster');
  await roster.getByRole('button', { name: 'Créer un personnage' }).click();
  await roster.getByRole('button', { name: 'Fermer la fenêtre' }).click();
  await expect(field(page, 'nom_personnage')).toHaveValue('');
  await runCommand(page, 'Kaela');
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');
});

test('opens the AideDD search for a named entry', async ({ page }) => {
  await openApp(page);
  const link = page.getByRole('link', { name: 'Rechercher « Épée longue » sur AideDD' });
  await expect(link).toHaveAttribute('href', 'https://www.aidedd.org/search/?q=%C3%89p%C3%A9e+longue');
  await expect(link).toHaveAttribute('target', '_blank');
});

test('speaks English after switching languages', async ({ page }) => {
  await openApp(page);
  await runCommand(page, 'anglais');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  const searchName = 'Search and quick commands';
  await clickSheetTool(page, searchName);
  const search = page.getByRole('combobox', { name: searchName });
  const grid = page.getByRole('grid', { name: 'Possible actions' });
  await search.fill('strength');
  await expect(grid.getByRole('row').first()).toContainText('Strength');
  await search.fill('+10 gp');
  await expect(grid.getByRole('row').first()).toContainText('0 → 10');
  await search.press('Enter');
  await expect(field(page, 'po')).toHaveValue('10');
});

test('does not ask for a rest again when coming back from the combat summary', async ({ page }) => {
  await openApp(page);
  await runCommand(page, 'repos court');
  const rest = page.getByRole('dialog', { name: /Repos court/ });
  await expect(rest).toBeVisible();
  await rest.getByRole('button', { name: 'Annuler' }).click();
  await expect(rest).toBeHidden();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await clickToolbarAction(page, 'Résumé');
  await expect(page.locator('main')).toHaveAttribute('data-view', 'combat-summary');
  await expect(rest).toBeHidden();
  await clickToolbarAction(page, 'Fiche');
  await expect(page.locator('main')).toHaveAttribute('data-view', 'sheet');
  await expect(page.locator('.rest-row')).toBeVisible();
  await expect(rest).toBeHidden();
});
