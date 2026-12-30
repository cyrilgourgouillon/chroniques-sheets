import { readFile } from 'node:fs/promises';
import appPackage from '../sheets/package.json' with { type: 'json' };
import {
  ANY_SCREEN, characterName, clickToolbarAction, expect, openApp, panel, readActiveCharacter, rename, revealToolbarActions, test,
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

test('opens a character from its link, older ones included, and follows the browser history', ANY_SCREEN, async ({ page, context }) => {
  await openApp(page);
  await expect(page).toHaveURL(/#\/characters\/[0-9a-z]{8}$/);
  const kaelaUrl = page.url();
  const kaelaId = await page.evaluate(() => JSON.parse(localStorage.getItem('perso_characters')).activeCharacterId);
  expect(kaelaId).toMatch(/^[a-f0-9-]{36}$/);
  await upload(page, 'Importer un personnage', '{"nom_personnage":"Mira"}');
  await expect(characterName(page)).toHaveText('Mira');
  const miraUrl = page.url();
  expect(miraUrl).not.toBe(kaelaUrl);

  await rename(page, 'Mira modifiée');
  await page.goBack();
  await expect(page).toHaveURL(kaelaUrl);
  await expect(characterName(page)).toHaveText('Kaela');
  await page.goForward();
  await expect(page).toHaveURL(miraUrl);
  await expect(characterName(page)).toHaveText('Mira modifiée');

  const direct = await context.newPage();
  const encodedKaelaId = Buffer.from(kaelaId.replaceAll('-', ''), 'hex').toString('base64url');
  const older = kaelaUrl.replace('/characters/', '/personnages/');
  // The combat summary is gone: its links open the sheet.
  for (const link of [`${kaelaUrl}/combat`, older, `${older.replace(/[^/]+$/, kaelaId)}/combat`, kaelaUrl.replace(/[^/]+$/, encodedKaelaId)]) {
    await direct.goto(link);
    await expect(direct).toHaveURL(kaelaUrl);
    await expect(characterName(direct)).toHaveText('Kaela');
  }
  await direct.goto(miraUrl.replace(/[^/]+$/, 'inconnu'));
  await expect(direct).toHaveURL(miraUrl);
  await expect(characterName(direct)).toHaveText('Mira modifiée');
  await direct.close();
});

test('switches independent sheets from the header, persists the selection, and confirms deletion', async ({ page }) => {
  await openApp(page);
  await revealToolbarActions(page);
  await rosterButton(page).focus();
  await page.keyboard.press('Enter');
  const roster = rosterDialog(page);
  const kaela = roster.getByRole('button', { name: /Kaela.*Guerrière de niveau 5.*Personnage actif/ });
  await kaela.click();
  await expect(kaela).toHaveAttribute('aria-current', 'true');
  await page.keyboard.press('Escape');
  await expect(roster).toHaveCount(0);

  const legacy = await page.evaluate(() => localStorage.getItem('perso_sheet'));
  await rename(page, 'Kaela avant transition');
  await openRoster(page);
  // Whoever is chosen is looked at behind the list. A new sheet is there to be filled in: the list makes room.
  await roster.getByRole('button', { name: 'Créer un personnage' }).click();
  await expect(characterName(page)).toHaveText('Sans nom');
  await expect(roster).toBeHidden();
  await rename(page, 'Mira');
  await expect(page.locator('#sheet-band')).toContainText('Niveau 1');
  await expect(page.locator('#section-armes .card')).toHaveCount(0);

  await choose(page, 'Kaela avant transition');
  await expect(characterName(page)).toHaveText('Kaela avant transition');
  await expect(page.locator('#section-armes .card-name')).toContainText('Épée longue');
  await choose(page, 'Mira');
  await expect(characterName(page)).toHaveText('Mira');
  await page.reload();
  await expect(characterName(page)).toHaveText('Mira');

  await openRoster(page);
  const duplicateDialog = await roster.elementHandle();
  await roster.getByRole('button', { name: 'Dupliquer le personnage' }).click();
  await expect(roster.getByRole('button', { name: 'Mira', exact: true })).toBeVisible();
  await expect(roster.getByRole('button', { name: /Mira.*Personnage actif/ })).toHaveAttribute('aria-current', 'true');
  expect(await duplicateDialog.evaluate((element) => element.isConnected && element.open)).toBe(true);
  await roster.getByRole('button', { name: 'Fermer la fenêtre' }).click();
  await expect(characterName(page)).toHaveText('Mira');
  await rename(page, 'Mira bis');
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
  await expect(characterName(page)).toHaveText('Kaela avant transition');
  expect(await page.evaluate(() => localStorage.getItem('perso_sheet'))).toBe(legacy);
});

test('uses all four file menu operations, merges safely and confirms replacement', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  const legacy = JSON.stringify({
    metadata: { version: '2.0' },
    life: { level: '3' },
    character: { identity: { characterName: 'Mira' } },
    notes: { notes: 'Une note\nEncore une ligne' },
    settings: { theme: 'wizard', combatSummaryLayout: { coins: true } },
  });
  await upload(page, 'Importer un personnage', legacy);
  await expect(characterName(page)).toHaveText('Mira');
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'wizard');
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
  await expect(characterName(page)).toHaveText('Kaela');
  await upload(page, 'Importer tous les personnages', JSON.stringify(archive));
  const merge = page.getByRole('button', { name: 'Fusionner avec les personnages existants' });
  await expect(merge).toBeFocused();
  await merge.click();
  await expect(characterName(page)).toHaveText('Kaela');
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
  await expect(characterName(page)).toHaveText('Ilyra');

  await upload(page, 'Importer tous les personnages', JSON.stringify(archive));
  page.once('dialog', (confirmation) => confirmation.accept());
  await replace.click();
  await expect(characterName(page)).toHaveText('Mira');

  await openRoster(page);
  await rosterDialog(page).getByRole('button', { name: 'Coller un JSON' }).click();
  pasteDialog = page.getByRole('dialog', { name: 'Ajouter depuis un JSON' });
  await pasteDialog.getByRole('textbox', { name: 'JSON du personnage' }).fill('{"nom_personnage":"Nera"}');
  await pasteDialog.getByRole('button', { name: 'Ajouter le personnage' }).click();
  await expect(characterName(page)).toHaveText('Nera');
  await rosterDialog(page).getByRole('button', { name: 'Fermer la fenêtre' }).click();

  const fileDialog = await fileMenu(page);
  await fileDialog.getByRole('button', { name: 'Charger' }).click();
  await fileDialog.getByRole('button', { name: 'Coller un JSON' }).click();
  pasteDialog = page.getByRole('dialog', { name: 'Ajouter depuis un JSON' });
  await pasteDialog.getByRole('textbox', { name: 'JSON du personnage' }).fill('{"nom_personnage":"Orin"}');
  await pasteDialog.getByRole('button', { name: 'Ajouter le personnage' }).click();
  await expect(characterName(page)).toHaveText('Orin');
});

test('recovers edits when reloaded in the same browser turn as input', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  await characterName(page).getByRole('button').click();
  await expect(panel(page)).toBeVisible();
  await page.evaluate(() => {
    const input = document.querySelector('.drawer-name');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'Kaela avant rechargement');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    window.location.reload();
  });
  await page.waitForLoadState('load');
  await expect(characterName(page)).toHaveText('Kaela avant rechargement');
  await expect.poll(async () => (await readActiveCharacter(page)).nom_personnage).toBe('Kaela avant rechargement');
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('perso_characters:draft:')))).toEqual([]);
});

test('keeps a stale draft after another tab deletes its character', ANY_SCREEN, async ({ page, context }) => {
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
  await rename(page, 'Brouillon de Kaela');
  await other.evaluate(() => window.__releaseDraftLock());
  await expect(page.getByRole('alert')).toContainText('a changé ou a été supprimé');
  await expect(characterName(page)).toHaveText('Brouillon de Kaela');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('perso_characters')).characters)).toEqual({});
  await page.reload();
  const recovery = page.getByRole('dialog', { name: 'Brouillon à récupérer' });
  await expect(recovery).toBeVisible();
  await recovery.getByRole('button', { name: 'Créer un personnage à partir du brouillon' }).click();
  await expect(characterName(page)).toHaveText('Brouillon de Kaela');
  await other.close();
});


test('flushes the JSON drawer before switching and keeps the other character unchanged', ANY_SCREEN, async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-desktop', 'elsewhere, the JSON covers the page');
  await openApp(page);
  await upload(page, 'Importer un personnage', '{"nom_personnage":"Mira"}');
  await expect(characterName(page)).toHaveText('Mira');
  await choose(page, 'Kaela');
  await expect(characterName(page)).toHaveText('Kaela');

  const drawer = await openJsonEditor(page);
  const editor = drawer.getByRole('textbox', { name: 'JSON brut éditable' });
  const json = JSON.parse(await editor.inputValue());
  json.character.identity.characterName = 'Kaela JSON';
  await editor.fill(JSON.stringify(json, null, 2));
  await choose(page, 'Mira');
  await expect(characterName(page)).toHaveText('Mira');
  await expect(drawer).toHaveCount(0);
  await choose(page, 'Kaela JSON');
  await expect(characterName(page)).toHaveText('Kaela JSON');
});

test('lets an invalid JSON draft block browser back navigation', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  const kaelaUrl = page.url();
  await upload(page, 'Importer un personnage', '{"nom_personnage":"Mira"}');
  await expect(characterName(page)).toHaveText('Mira');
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
  await expect(characterName(page)).toHaveText('Kaela');
});

test('folds the commands of the top bar into a menu on a small phone', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 640 });
  await openApp(page);
  const menu = page.locator('#toolbar').getByRole('button', { name: 'Menu', exact: true });
  const settings = page.locator('#toolbar-actions').getByRole('button', { name: 'Paramètres', exact: true });
  await expect(settings).toBeHidden();
  await menu.press('Enter');
  await expect(settings).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(rosterButton(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(settings).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.click();
  await page.mouse.click(10, 400);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');

  await clickToolbarAction(page, 'Paramètres');
  await page.getByRole('dialog', { name: 'Paramètres de la fiche' }).getByRole('button', { name: 'Terminé', exact: true }).click();
  await expect(menu).toBeFocused();
});

test('a first visit speaks the language of the browser, and shows what a sheet can hold', async ({ browser, page }) => {
  const context = await browser.newContext({ locale: 'en-US', viewport: page.viewportSize() });
  const visitor = await context.newPage();
  await visitor.goto(test.info().project.use.baseURL);
  const welcome = visitor.locator('#empty-roster');
  await expect(welcome.getByRole('heading')).toHaveText('No characters');
  await welcome.getByRole('radio', { name: 'Français' }).check({ force: true });
  await expect(welcome.getByRole('heading')).toHaveText('Aucun personnage');
  await expect(welcome.getByRole('link', { name: /^Chroniques Portraits/ })).toHaveAttribute('href', '/chroniques-sheets/portraits/');
  await welcome.getByRole('radio', { name: 'English' }).check({ force: true });
  await welcome.getByRole('button', { name: 'Try with an example' }).click();
  await expect(characterName(visitor)).toHaveText('Isolde Brumefer');
  await visitor.getByRole('button', { name: 'No, thanks' }).click();
  await expect(visitor.locator('#sheet-band')).toContainText('Level 7 Bard');
  // It stays that way, now that there is a sheet.
  await visitor.reload();
  await expect(visitor.locator('#sheet-band')).toContainText('Level 7 Bard');
  await context.close();
});
