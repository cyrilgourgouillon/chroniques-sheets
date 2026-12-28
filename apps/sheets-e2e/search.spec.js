import {
  ANY_SCREEN, characterName, expect, expectSaved, finishPanel, openApp, openChapter, openSettings, panel, readActiveCharacter, test,
} from './fixtures.js';
import { runCommand, searchQuery } from './helpers/commands.js';

const status = (page) => page.locator('#save-status');
const selectedRow = (page) => page.locator('.palette-row[aria-selected="true"]');

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
});

test('finds a weapon and rolls any of its actions from the keyboard', ANY_SCREEN, async ({ page }) => {
  const search = await searchQuery(page, 'epee');
  await expect(selectedRow(page)).toContainText('Épée longue');
  await search.press('ArrowRight');
  await expect(selectedRow(page).locator('[data-chosen]')).toContainText('Dégâts');
  await search.press('Enter');
  await expect(page.locator('.palette')).toHaveCount(0);
  await expect(page.locator('.dice-flash').getByRole('status')).toContainText('Épée longue · dégâts');
});

test('changes hit points, coins and stock with signed numbers, then undoes', async ({ page }) => {
  await runCommand(page, '-12');
  await expect(page.locator('#sheet-band .hp-value b')).toHaveText('13');
  await expect(status(page)).toContainText('20 → 13');
  const search = await searchQuery(page, '+10 po');
  // Kept open, the search chains several changes.
  await search.press('Shift+Enter');
  await expect(search).toHaveValue('');
  await search.fill('-1 potion');
  await search.press('Enter');
  await expect.poll(async () => {
    const { po, inventaire1_quantite: potions } = await readActiveCharacter(page);
    return [po, potions];
  }).toEqual(['10', '1']);
  await page.getByRole('button', { name: 'Annuler la dernière modification' }).click();
  await expect.poll(async () => (await readActiveCharacter(page)).inventaire1_quantite).toBe('2');
});

test('reveals an ellipsized search result on hover or touch hold', async ({ page, isMobile }) => {
  const name = 'Astrolabe des sept mers, gravé des cartes de toutes les îles et des constellations du grand nord';
  await runCommand(page, `+ objet ${name}`);
  await expectSaved(page, { inventaire2_nom: name, inventaire2_quantite: '1' });
  await searchQuery(page, '+1 astrolabe');
  const label = page.locator('.palette-text strong').filter({ hasText: name });
  await expect(label).toBeVisible();
  expect(await label.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  const tooltip = page.locator('.overflow-tooltip');

  if (isMobile) {
    const { x, y, width, height } = await label.boundingBox();
    const position = { x: x + width / 2, y: y + height / 2 };
    const client = await page.context().newCDPSession(page);
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [position] });
    await expect(tooltip).toHaveText(`+1 × ${name}`);
    await expect(tooltip).toBeInViewport({ ratio: 1 });
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(tooltip).toBeHidden();
    await expect(label).toBeVisible();
    await label.tap();
    await expectSaved(page, { inventaire2_quantite: '2' });
  } else {
    await label.hover();
    await expect(tooltip).toHaveText(`+1 × ${name}`);
    await expect(tooltip).toBeInViewport({ ratio: 1 });
    await tooltip.hover();
    await expect(tooltip).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(tooltip).toBeHidden();
  }
});

test('adds a row in its panel, and takes an item in without asking more', async ({ page }) => {
  await runCommand(page, '+ sort Mur de feu');
  await expect(panel(page).getByRole('textbox', { name: 'Nom du sort' })).toHaveValue('Mur de feu');
  await panel(page).getByRole('radio', { name: '4', exact: true }).check({ force: true });
  await panel(page).locator('.fold').filter({ hasText: 'Particularités' }).locator('summary').click();
  for (const name of ['Verbale', 'Somatique', 'Matériel']) {
    await panel(page).getByRole('checkbox', { name, exact: true }).check();
  }
  await finishPanel(page, 'Ajouter');
  await openChapter(page, 'Magie');
  const card = page.getByRole('region', { name: 'Niveau 4' }).locator('.card').filter({ hasText: 'Mur de feu' });
  await card.locator('.card-name').click();
  await expect(card.locator('.facts')).toContainText('Verbale, Somatique, Matériel');

  await runCommand(page, '+ objet torche 3');
  await expect(status(page)).toHaveText('torche ajouté');
  await expect(panel(page)).toHaveCount(0);
  await expectSaved(page, { inventaire2_nom: 'torche', inventaire2_quantite: '3' });
});

test('goes to what it finds, wherever it is on the page', async ({ page }) => {
  await runCommand(page, 'voir médaillon');
  const quest = page.locator('.card-name', { hasText: 'Retrouver le médaillon' });
  await expect(quest).toBeInViewport();
  await expect(quest).toBeFocused();
  await expect(quest).toHaveAttribute('aria-expanded', 'true');
});

test('runs commands, and switches character', ANY_SCREEN, async ({ page }) => {
  await searchQuery(page, '>');
  await expect(page.locator('.palette-row').first()).toBeVisible();
  await runCommand(page, 'repos long');
  await expect(panel(page)).toContainText('Ce repos rend');
  await finishPanel(page, 'Annuler');
  await runCommand(page, 'thème magicien');
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'wizard');

  await page.locator('input[type="file"]').setInputFiles({ name: 'mira.json', mimeType: 'application/json', buffer: Buffer.from('{"nom_personnage":"Mira"}') });
  await expect(characterName(page)).toHaveText('Mira');
  await runCommand(page, 'Kaela');
  await expect(characterName(page)).toHaveText('Kaela');
});

test('leads to every theme, and to the dice once some were found', ANY_SCREEN, async ({ page }) => {
  const rows = page.locator('.palette-row');
  await searchQuery(page, '>');
  await expect(rows.filter({ hasText: 'Changer de thème' })).toBeVisible();
  await expect(rows.filter({ hasText: 'Changer de dés' })).toHaveCount(0);
  await runCommand(page, 'changer de thème');
  await expect(rows).toHaveCount(24);
  await expect(rows.filter({ hasText: 'Actuel' })).toHaveCount(1);
  await rows.filter({ hasText: 'Druide' }).getByRole('gridcell').click();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'druid');

  await page.evaluate(() => localStorage.setItem('chroniques-des', JSON.stringify({ found: ['ember', 'frost'] })));
  await page.reload();
  await runCommand(page, 'changer de dés');
  await expect(rows).toHaveCount(4);
  await rows.filter({ hasText: 'Givre' }).getByRole('gridcell').click();
  await expectSaved(page, { jeu_de_des: 'frost' });
});

test('opens the panels, the settings, the files and the characters that it names', ANY_SCREEN, async ({ page }) => {
  for (const [query, title] of [['modifier les compétences', 'Compétences'], ['monnaie', 'Pièces'], ['langues', 'Maîtrises'], ['modifier la force', 'Force']]) {
    await runCommand(page, query);
    await expect(panel(page)).toContainText(title);
    await page.keyboard.press('Escape');
    await expect(panel(page)).toHaveCount(0);
  }
  const settings = page.getByRole('dialog', { name: 'Paramètres de la fiche' });
  for (const [query, tab] of [['paramètres des dés', 'Dés'], ['taille des dés', 'Lancers'], ['paramètres d’affichage', 'Affichage']]) {
    await runCommand(page, query);
    await expect(settings.getByRole('tab', { name: tab })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Escape');
    await expect(settings).toHaveCount(0);
  }
  await runCommand(page, 'réduire les animations');
  await expect(status(page)).toHaveText('Réduire les animations : activé');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('perso_preferences')).reduceMotion)).toBe(true);
  await runCommand(page, 'couleur des dés');
  await runCommand(page, 'rubis');
  await expectSaved(page, { couleur_d20: 'ruby' });

  await runCommand(page, 'coller un json');
  await expect(page.getByRole('dialog', { name: 'Ajouter depuis un JSON' })).toBeVisible();
  await page.keyboard.press('Escape');
  const chooser = page.waitForEvent('filechooser');
  await runCommand(page, 'importer');
  await (await chooser).setFiles({ name: 'mira.json', mimeType: 'application/json', buffer: Buffer.from('{"nom_personnage":"Mira"}') });
  await expect(characterName(page)).toHaveText('Mira');
  const backup = page.waitForEvent('download');
  await runCommand(page, 'exporter tous les personnages');
  expect((await backup).suggestedFilename()).toMatch(/json$/);
  await runCommand(page, 'personnages');
  await expect(page.getByRole('dialog', { name: /Personnages/ })).toBeVisible();
});

test('answers to single keys, but never while typing', async ({ page, isMobile }) => {
  test.skip(isMobile, 'needs a keyboard');
  await page.keyboard.press('1');
  await expect(page.locator('.dice-flash').getByRole('status')).toContainText('Épée longue · attaque');
  await page.keyboard.press('Enter');
  await page.keyboard.press('v');
  await expect(page.getByRole('radio', { name: 'Avantage', exact: true })).toBeChecked();
  const inspiration = page.getByRole('button', { name: 'Inspiration', exact: true });
  await expect(inspiration).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('i');
  await expect(inspiration).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('/');
  const search = page.getByRole('combobox', { name: 'Rechercher et commandes rapides' });
  await expect(search).toBeFocused();
  await page.keyboard.type('bd');
  await expect(search).toHaveValue('bd');
  await page.keyboard.press('Escape');
  await expect(search).not.toBeFocused();
  await page.keyboard.press('?');
  const help = page.getByRole('dialog', { name: 'Aide et raccourcis' });
  await help.getByRole('button', { name: /^Essayer « -12 »/ }).click();
  await expect(search).toHaveValue('-12');
});

test('leaves the single keys alone, for who turns them off', async ({ page, isMobile }) => {
  test.skip(isMobile, 'needs a keyboard');
  await openSettings(page, 'Affichage');
  await page.getByRole('switch', { name: /^Raccourcis à une touche/ }).press('Space');
  await page.getByRole('button', { name: 'Terminé' }).click();
  const search = page.getByRole('combobox', { name: 'Rechercher et commandes rapides' });
  for (const key of ['1', 'v', 'i', '/', '?']) await page.keyboard.press(key);
  await expect(page.locator('.dice-flash')).toHaveCount(0);
  await expect(page.getByRole('radio', { name: 'Normal', exact: true })).toBeChecked();
  await expect(page.getByRole('button', { name: 'Inspiration', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(search).not.toBeFocused();
  await page.keyboard.press('Control+k');
  await expect(search).toBeFocused();
});

test('speaks English after switching languages', ANY_SCREEN, async ({ page }) => {
  await openSettings(page, 'Affichage');
  await page.getByRole('radio', { name: 'English' }).check();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('#sheet-band')).toContainText('Level 5 Guerrière');
  await expect(page.getByRole('heading', { name: 'Attacks' })).toBeVisible();
  const search = page.getByRole('combobox', { name: 'Search and quick commands' });
  await search.focus();
  await search.fill('long rest');
  await search.press('Enter');
  await expect(panel(page)).toContainText('This rest gives back');
});
