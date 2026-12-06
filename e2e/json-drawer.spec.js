import {
  expect, field, openApp, test,
} from './fixtures.js';
import { openJsonEditor } from './helpers/commands.js';

test('offers raw JSON editing only on desktop', async ({ page }, testInfo) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Fichier' }).click();
  const fileDialog = page.getByRole('dialog', { name: 'Fichier' });

  if (testInfo.project.name === 'chromium-desktop') {
    const openJsonButton = fileDialog.getByRole('button', { name: 'Ouvrir l’éditeur JSON' });
    await expect(openJsonButton).toBeVisible();
    await openJsonButton.click();

    const drawer = page.getByRole('complementary', { name: 'JSON de la fiche' });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('textbox', { name: 'JSON brut éditable' })).toBeVisible();
    await expect(fileDialog).toHaveCount(0);
    await expect(drawer.locator('.json-key').first()).toBeVisible();
    const geometry = await page.evaluate(() => ({
      drawerHeight: document.querySelector('#sheet-json-drawer').getBoundingClientRect().height,
      viewportHeight: window.innerHeight,
      mainWidth: document.querySelector('main').getBoundingClientRect().width,
      viewportWidth: window.innerWidth,
    }));
    expect(geometry.drawerHeight).toBe(geometry.viewportHeight);
    expect(geometry.mainWidth).toBeLessThan(geometry.viewportWidth);
  } else {
    await expect(fileDialog.locator('.file-actions-json-group')).toHaveCount(0);
  }
});

test('copies JSON and autosaves valid edits but leaves invalid drafts unapplied', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-desktop', 'JSON editor is desktop-only');
  await openApp(page);
  const drawer = await openJsonEditor(page);
  const editor = drawer.getByRole('textbox', { name: 'JSON brut éditable' });
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const initialJson = await editor.inputValue();
  await drawer.getByRole('button', { name: 'Copier tout' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(initialJson);

  await editor.fill('{invalid');
  await expect(drawer.getByRole('status')).toContainText('JSON invalide');
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');

  const editedJson = JSON.parse(initialJson);
  editedJson.character.identity.characterName = 'Kaela JSON';
  await editor.fill(JSON.stringify(editedJson, null, 2));
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela JSON');
  await expect(drawer.getByRole('status')).toContainText('Modifications enregistrées.');
  await expect(drawer).toBeVisible();
});

test('applies a valid JSON draft when the drawer closes before autosave fires', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-desktop', 'JSON editor is desktop-only');
  await openApp(page);
  const drawer = await openJsonEditor(page);
  const editor = drawer.getByRole('textbox', { name: 'JSON brut éditable' });
  const edited = JSON.parse(await editor.inputValue());
  edited.character.identity.characterName = 'Kaela fermeture';
  await editor.fill(JSON.stringify(edited, null, 2));
  // Close immediately, well inside the 1s autosave debounce.
  await drawer.getByRole('button', { name: 'Fermer le JSON' }).click();

  await expect(drawer).toHaveCount(0);
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela fermeture');
  await expect.poll(() => page.evaluate(() => {
    const stored = localStorage.getItem('perso_sheet');
    return stored ? JSON.parse(stored).character?.identity?.characterName : undefined;
  })).toBe('Kaela fermeture');
});

test('asks before discarding an invalid draft on close', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-desktop', 'JSON editor is desktop-only');
  await openApp(page);
  const drawer = await openJsonEditor(page);
  await drawer.getByRole('textbox', { name: 'JSON brut éditable' }).fill('{invalid');

  page.once('dialog', (dialog) => dialog.dismiss());
  await drawer.getByRole('button', { name: 'Fermer le JSON' }).click();
  await expect(drawer).toBeVisible();
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');
});
