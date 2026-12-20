import { readFile } from 'node:fs/promises';
import appPackage from '../package.json' with { type: 'json' };
import {
  clickToolbarAction, expect, field, openApp, readActiveCharacter, revealToolbarActions, test,
} from './fixtures.js';
import { openJsonEditor } from './helpers/commands.js';

const rosterButton = (page) => page.locator('#roster-launcher');
const openRoster = (page) => clickToolbarAction(page, /Changer de personnage|Personnages|Switch character/);
const rosterDialog = (page) => page.getByRole('dialog', { name: 'Personnages' });

async function choose(page, name) {
  await openRoster(page);
  const roster = rosterDialog(page);
  const dialog = await roster.elementHandle();
  const selected = roster.getByRole('button', { name: new RegExp(name) });
  await selected.click();
  await expect(selected).toHaveAttribute('aria-current', 'true');
  expect(await dialog.evaluate((element) => element.isConnected && element.open)).toBe(true);
  await roster.getByRole('button', { name: 'Fermer la fenêtre' }).click();
  const menu = page.locator('#toolbar-menu-toggle');
  await expect(await menu.isVisible() ? menu : rosterButton(page)).toBeFocused();
}

async function fileMenu(page) {
  await clickToolbarAction(page, 'Fichier');
  return page.getByRole('dialog', { name: 'Fichier' });
}

async function upload(page, kind, data) {
  const dialog = await fileMenu(page);
  await dialog.getByRole('button', { name: 'Charger', exact: true }).click();
  const chooser = page.waitForEvent('filechooser');
  await dialog.getByRole('button', { name: kind }).click();
  await (await chooser).setFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(data) });
}

test('opens character and combat routes directly and restores them through browser history', async ({ page, context }) => {
  await openApp(page);
  await expect(page).toHaveURL(/#\/characters\/[0-9a-z]{8}$/);
  const kaelaUrl = page.url();
  const kaelaId = await page.evaluate(() => JSON.parse(localStorage.getItem('perso_characters')).activeCharacterId);
  expect(kaelaId).toMatch(/^[a-f0-9-]{36}$/);
  await upload(page, 'Importer un personnage', '{"nom_personnage":"Mira"}');
  await expect(field(page, 'nom_personnage')).toHaveValue('Mira');
  const miraUrl = page.url();
  expect(miraUrl).not.toBe(kaelaUrl);

  await field(page, 'nom_personnage').fill('Mira modifiée');
  await page.goBack();
  await expect(page).toHaveURL(kaelaUrl);
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');
  await page.goForward();
  await expect(page).toHaveURL(miraUrl);
  await expect(field(page, 'nom_personnage')).toHaveValue('Mira modifiée');

  await clickToolbarAction(page, 'Résumé');
  await expect(page).toHaveURL(`${miraUrl}/combat`);
  await expect(page.locator('main')).toHaveAttribute('data-view', 'combat-summary');
  await page.reload();
  await expect(page.locator('main')).toHaveAttribute('data-view', 'combat-summary');
  await page.goBack();
  await expect(page).toHaveURL(miraUrl);
  await expect(field(page, 'nom_personnage')).toHaveValue('Mira modifiée');

  const direct = await context.newPage();
  await direct.goto(`${kaelaUrl}/combat`);
  await expect(direct.locator('main')).toHaveAttribute('data-view', 'combat-summary');
  await expect(direct.locator('#roster-launcher')).toContainText('Kaela');
  const legacyKaelaUrl = kaelaUrl.replace('/characters/', '/personnages/');
  await direct.goto(`${legacyKaelaUrl.replace(/[^/]+$/, kaelaId)}/combat`);
  await expect(direct).toHaveURL(`${kaelaUrl}/combat`);
  await expect(direct.locator('#roster-launcher')).toContainText('Kaela');
  const encodedKaelaId = Buffer.from(kaelaId.replaceAll('-', ''), 'hex').toString('base64url');
  await direct.goto(`${kaelaUrl.replace(/[^/]+$/, encodedKaelaId)}/combat`);
  await expect(direct).toHaveURL(`${kaelaUrl}/combat`);
  await clickToolbarAction(direct, 'Fiche');
  await expect(direct).toHaveURL(kaelaUrl);
  await expect(field(direct, 'nom_personnage')).toHaveValue('Kaela');
  await direct.goto(legacyKaelaUrl);
  await expect(direct).toHaveURL(kaelaUrl);
  await expect(field(direct, 'nom_personnage')).toHaveValue('Kaela');
  await direct.goto(`${miraUrl.replace(/[^/]+$/, 'inconnu')}/combat`);
  await expect(direct).toHaveURL(miraUrl);
  await expect(field(direct, 'nom_personnage')).toHaveValue('Mira modifiée');
  await direct.close();
});

test('switches independent sheets from the header, persists the selection, and confirms deletion', async ({ page }) => {
  await openApp(page);
  await revealToolbarActions(page);
  await rosterButton(page).focus();
  await page.keyboard.press('Enter');
  const roster = rosterDialog(page);
  const kaela = roster.getByRole('button', { name: /Kaela.*Guerrière.*Niveau 5.*Personnage actif/ });
  await kaela.click();
  await expect(kaela).toHaveAttribute('aria-current', 'true');
  await page.keyboard.press('Escape');
  await expect(roster).toHaveCount(0);

  const legacy = await page.evaluate(() => localStorage.getItem('perso_sheet'));
  await field(page, 'nom_personnage').fill('Kaela avant transition');
  await openRoster(page);
  const createDialog = await roster.elementHandle();
  await roster.getByRole('button', { name: 'Créer un personnage' }).click();
  await expect(roster.getByRole('button', { name: /Sans nom.*Personnage actif/ })).toHaveAttribute('aria-current', 'true');
  expect(await createDialog.evaluate((element) => element.isConnected && element.open)).toBe(true);
  await roster.getByRole('button', { name: 'Fermer la fenêtre' }).click();
  await expect(field(page, 'nom_personnage')).toHaveValue('');
  await field(page, 'nom_personnage').fill('Mira');
  await expect(field(page, 'niveau')).not.toHaveValue('5');
  await expect(field(page, 'arme1_nom')).toHaveValue('');

  await choose(page, 'Kaela avant transition');
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela avant transition');
  await expect(field(page, 'niveau')).toHaveValue('5');
  await expect(field(page, 'arme1_nom')).toHaveValue('Épée longue');
  await choose(page, 'Mira');
  await expect(field(page, 'nom_personnage')).toHaveValue('Mira');
  await page.reload();
  await expect(field(page, 'nom_personnage')).toHaveValue('Mira');

  await openRoster(page);
  const duplicateDialog = await roster.elementHandle();
  await roster.getByRole('button', { name: 'Dupliquer le personnage' }).click();
  await expect(roster.getByRole('button', { name: 'Mira', exact: true })).toBeVisible();
  await expect(roster.getByRole('button', { name: /Mira.*Personnage actif/ })).toHaveAttribute('aria-current', 'true');
  expect(await duplicateDialog.evaluate((element) => element.isConnected && element.open)).toBe(true);
  await roster.getByRole('button', { name: 'Fermer la fenêtre' }).click();
  await expect(field(page, 'nom_personnage')).toHaveValue('Mira');
  await field(page, 'nom_personnage').fill('Mira bis');
  await openRoster(page);
  const deleteDialog = await roster.elementHandle();
  await expect(roster.getByRole('button', { name: 'Mira', exact: true })).toBeVisible();
  const deletion = roster.getByRole('button', { name: 'Supprimer le personnage' });
  await Promise.all([
    page.waitForEvent('dialog').then((dialog) => dialog.dismiss()),
    deletion.click(),
  ]);
  await expect(page.locator('main')).not.toHaveAttribute('aria-busy', 'true');
  await expect(roster.getByRole('button', { name: /Mira bis/ })).toBeVisible();
  await Promise.all([
    page.waitForEvent('dialog').then((dialog) => dialog.accept()),
    deletion.click(),
  ]);
  await expect(roster.getByRole('button', { name: /Kaela avant transition/ })).toHaveAttribute('aria-current', 'true');
  expect(await deleteDialog.evaluate((element) => element.isConnected && element.open)).toBe(true);
  await roster.getByRole('button', { name: 'Fermer la fenêtre' }).click();
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela avant transition');
  expect(await page.evaluate(() => localStorage.getItem('perso_sheet'))).toBe(legacy);

  const positions = await page.locator('#toolbar').evaluate((el) => ({
    scrollWidth: el.scrollWidth, viewport: document.documentElement.clientWidth,
  }));
  expect(positions.scrollWidth).toBeLessThanOrEqual(positions.viewport);

  await clickToolbarAction(page, 'Paramètres');
  await page.getByRole('dialog', { name: 'Paramètres de la fiche' }).getByRole('combobox', { name: /^Langue/ }).selectOption('en');
  await page.getByRole('button', { name: 'Done' }).click();
  await openRoster(page);
  await expect(page.getByRole('dialog', { name: 'Characters' }).getByRole('button', { name: 'Create a character' })).toBeVisible();
});

test('keeps the character selector open when importing a sheet', async ({ page }) => {
  await openApp(page);
  await openRoster(page);
  const roster = rosterDialog(page);
  const dialog = await roster.elementHandle();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    roster.getByRole('button', { name: 'Importer un personnage' }).click(),
  ]);
  await expect(roster).toBeVisible();
  await chooser.setFiles({ name: 'mira.json', mimeType: 'application/json', buffer: Buffer.from('{"nom_personnage":"Mira"}') });
  await expect(roster.getByRole('button', { name: /Mira/ })).toHaveAttribute('aria-current', 'true');
  expect(await dialog.evaluate((element) => element.isConnected && element.open)).toBe(true);
});

test('uses all four file menu operations, merges safely and confirms replacement', async ({ page }) => {
  await openApp(page);
  const legacy = JSON.stringify({
    metadata: { version: '2.0' },
    life: { level: '3' },
    character: { identity: { characterName: 'Mira' } },
    notes: { notes: 'Une note\nEncore une ligne' },
    settings: { theme: 'wizard', combatSummaryLayout: { coins: true } },
  });
  await upload(page, 'Importer un personnage', legacy);
  await expect(field(page, 'nom_personnage')).toHaveValue('Mira');
  await expect(page.locator('main')).toHaveAttribute('data-theme', 'wizard');
  expect((await readActiveCharacter(page)).notes).toBe('Une note\nEncore une ligne');

  const dialog = await fileMenu(page);
  await dialog.getByRole('button', { name: 'Sauvegarder' }).click();
  const [individual] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name: 'Exporter le personnage', exact: true }).click(),
  ]);
  const single = JSON.parse(await readFile(await individual.path(), 'utf8'));
  expect(single.metadata.version).toBe(appPackage.version);
  expect(single.character.identity.characterName).toBe('Mira');
  expect(single.characters).toBeUndefined();

  await dialog.getByRole('button', { name: 'Sauvegarder' }).click();
  const [backup] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name: 'Exporter tous les personnages' }).click(),
  ]);
  const archive = JSON.parse(await readFile(await backup.path(), 'utf8'));
  expect(archive.metadata).toMatchObject({ version: appPackage.version, type: 'collection' });
  expect(Object.keys(archive.characters)).toHaveLength(2);
  await page.keyboard.press('Escape');

  await upload(page, 'Importer un personnage', JSON.stringify(archive));
  await expect(page.locator('#save-status')).toContainText('Fichier de personnage invalide');
  await upload(page, 'Importer tous les personnages', legacy);
  await expect(page.locator('#save-status')).toContainText('Sauvegarde invalide');

  await choose(page, 'Kaela');
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');
  await upload(page, 'Importer tous les personnages', JSON.stringify(archive));
  const merge = page.getByRole('button', { name: 'Fusionner avec les personnages existants' });
  await expect(merge).toBeFocused();
  await merge.click();
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');
  await expect.poll(() => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('perso_characters')).characters).length)).toBe(2);

  const empty = { ...archive, characters: {}, activeCharacterId: null };
  await upload(page, 'Importer tous les personnages', JSON.stringify(empty));
  const replace = page.getByRole('button', { name: 'Remplacer la collection' });
  page.once('dialog', (confirmation) => confirmation.dismiss());
  await replace.click();
  await expect(replace).toBeVisible();
  page.once('dialog', (confirmation) => confirmation.accept());
  await replace.click();
  await expect(page.getByRole('heading', { name: 'Aucun personnage' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Aucun personnage' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Créer un personnage' })).toBeVisible();

  await page.getByRole('button', { name: 'Coller un JSON' }).click();
  let pasteDialog = page.getByRole('dialog', { name: 'Ajouter depuis un JSON' });
  const pastedJson = pasteDialog.getByRole('textbox', { name: 'JSON du personnage' });
  const jsonValidity = pasteDialog.getByRole('status');
  await expect(jsonValidity).toContainText('En attente');
  await pastedJson.fill('{');
  await expect(jsonValidity).toContainText('Invalide');
  await pasteDialog.getByRole('button', { name: 'Ajouter le personnage' }).click();
  await expect(pasteDialog.getByRole('alert')).toContainText('JSON invalide');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => navigator.clipboard.writeText('{"nom_personnage":"Ilyra"}'));
  await pasteDialog.getByRole('button', { name: 'Coller depuis le presse-papiers' }).click();
  await expect(pastedJson).toHaveValue('{"nom_personnage":"Ilyra"}');
  await expect(jsonValidity).toContainText('Valide');
  await pasteDialog.getByRole('button', { name: 'Ajouter le personnage' }).click();
  await expect(field(page, 'nom_personnage')).toHaveValue('Ilyra');

  await upload(page, 'Importer tous les personnages', JSON.stringify(archive));
  page.once('dialog', (confirmation) => confirmation.accept());
  await replace.click();
  await expect(field(page, 'nom_personnage')).toHaveValue('Mira');

  await openRoster(page);
  await rosterDialog(page).getByRole('button', { name: 'Coller un JSON' }).click();
  pasteDialog = page.getByRole('dialog', { name: 'Ajouter depuis un JSON' });
  await pasteDialog.getByRole('textbox', { name: 'JSON du personnage' }).fill('{"nom_personnage":"Nera"}');
  await pasteDialog.getByRole('button', { name: 'Ajouter le personnage' }).click();
  await expect(field(page, 'nom_personnage')).toHaveValue('Nera');
  await rosterDialog(page).getByRole('button', { name: 'Fermer la fenêtre' }).click();

  const fileDialog = await fileMenu(page);
  await fileDialog.getByRole('button', { name: 'Charger' }).click();
  await fileDialog.getByRole('button', { name: 'Coller un JSON' }).click();
  pasteDialog = page.getByRole('dialog', { name: 'Ajouter depuis un JSON' });
  await pasteDialog.getByRole('textbox', { name: 'JSON du personnage' }).fill('{"nom_personnage":"Orin"}');
  await pasteDialog.getByRole('button', { name: 'Ajouter le personnage' }).click();
  await expect(field(page, 'nom_personnage')).toHaveValue('Orin');
});

test('recovers edits when reloaded in the same browser turn as input', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => {
    const input = document.querySelector('[data-field="nom_personnage"]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'Kaela avant rechargement');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    window.location.reload();
  });
  await page.waitForLoadState('load');
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela avant rechargement');
  await expect.poll(async () => (await readActiveCharacter(page)).nom_personnage).toBe('Kaela avant rechargement');
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('perso_characters:draft:')))).toEqual([]);
});

test('keeps a stale draft after another tab deletes its character', async ({ page, context }) => {
  await openApp(page);
  const other = await context.newPage();
  await openApp(other);
  await other.evaluate(() => new Promise((resolve) => {
    navigator.locks.request('perso_characters', async () => {
      const release = new Promise((done) => { window.__releaseDraftLock = done; });
      resolve();
      await release;
      const collection = JSON.parse(localStorage.getItem('perso_characters'));
      collection.activeCharacterId = null;
      collection.characters = {};
      localStorage.setItem('perso_characters', JSON.stringify(collection));
    });
  }));
  await field(page, 'nom_personnage').fill('Brouillon de Kaela');
  await other.evaluate(() => window.__releaseDraftLock());
  await expect(page.getByRole('alert')).toContainText('a changé ou a été supprimé');
  await expect(field(page, 'nom_personnage')).toHaveValue('Brouillon de Kaela');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('perso_characters')).characters)).toEqual({});
  await page.reload();
  const recovery = page.getByRole('dialog', { name: 'Brouillon à récupérer' });
  await expect(recovery).toBeVisible();
  await recovery.getByRole('button', { name: 'Créer un personnage à partir du brouillon' }).click();
  await expect(field(page, 'nom_personnage')).toHaveValue('Brouillon de Kaela');
  await other.close();
});


test('flushes the JSON drawer before switching and keeps the other character unchanged', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-desktop', 'JSON editor is desktop-only');
  await openApp(page);
  await upload(page, 'Importer un personnage', '{"nom_personnage":"Mira"}');
  await expect(field(page, 'nom_personnage')).toHaveValue('Mira');
  await choose(page, 'Kaela');
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');

  const drawer = await openJsonEditor(page);
  const editor = drawer.getByRole('textbox', { name: 'JSON brut éditable' });
  const json = JSON.parse(await editor.inputValue());
  json.character.identity.characterName = 'Kaela JSON';
  await editor.fill(JSON.stringify(json, null, 2));
  await choose(page, 'Mira');
  await expect(field(page, 'nom_personnage')).toHaveValue('Mira');
  await expect(drawer).toHaveCount(0);
  await choose(page, 'Kaela JSON');
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela JSON');
});

test('lets an invalid JSON draft block browser back navigation', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-desktop', 'JSON editor is desktop-only');
  await openApp(page);
  const kaelaUrl = page.url();
  await upload(page, 'Importer un personnage', '{"nom_personnage":"Mira"}');
  await expect(field(page, 'nom_personnage')).toHaveValue('Mira');
  const miraUrl = page.url();
  const drawer = await openJsonEditor(page);
  const editor = drawer.getByRole('textbox', { name: 'JSON brut éditable' });
  await editor.fill('{');

  const dismissed = page.waitForEvent('dialog').then((dialog) => dialog.dismiss());
  await page.goBack();
  await dismissed;
  await expect(page).toHaveURL(miraUrl);
  await expect(editor).toHaveValue('{');

  const accepted = page.waitForEvent('dialog').then((dialog) => dialog.accept());
  await page.goBack();
  await accepted;
  await expect(page).toHaveURL(kaelaUrl);
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');
});

test('opens the compact mobile header menu without shifting the sheet', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 640 });
  await openApp(page);

  const toolbar = page.locator('#toolbar');
  const menu = toolbar.getByRole('button', { name: 'Menu', exact: true });
  const actions = page.locator('#toolbar-actions');
  const settings = actions.getByRole('button', { name: 'Paramètres', exact: true });
  const sheet = page.locator('.sheet');
  const initialY = (await sheet.boundingBox()).y;

  await expect(toolbar.getByRole('heading', { name: 'Chroniques Sheets', exact: true })).toBeVisible();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(settings).toBeHidden();
  await menu.focus();
  await menu.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  const commands = actions.getByRole('button');
  await expect(commands).toHaveCount(5);
  const rows = await commands.evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().top));
  expect(new Set(rows).size).toBe(5);
  expect((await sheet.boundingBox()).y).toBe(initialY);
  await page.keyboard.press('Tab');
  await expect(rosterButton(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(settings).toBeHidden();
  await expect(menu).toBeFocused();

  await menu.click();
  await page.mouse.click(10, 400);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');

  await clickToolbarAction(page, 'Paramètres');
  const dialog = page.getByRole('dialog', { name: 'Paramètres de la fiche' });
  await expect(dialog).toBeVisible();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await dialog.getByRole('button', { name: 'Terminé', exact: true }).click();
  await expect(menu).toBeFocused();
});
