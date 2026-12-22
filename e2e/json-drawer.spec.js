import {
  clickToolbarAction, expect, field, openApp, readActiveCharacter, test,
} from './fixtures.js';
import { openJsonEditor } from './helpers/commands.js';

test('offers raw JSON editing only on desktop', async ({ page }, testInfo) => {
  await openApp(page);
  await clickToolbarAction(page, 'Fichier');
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

test('fits the sheet controls into the space beside the JSON editor', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-desktop', 'JSON editor opens from the desktop file menu');
  await page.setViewportSize({ width: 1408, height: 880 });
  await openApp(page);
  await openJsonEditor(page);
  await page.evaluate(() => document.fonts.ready);

  for (const width of [1200, 1408, 1600, 1920, 2560]) {
    await page.setViewportSize({ width, height: 880 });
    const issues = await page.evaluate(() => {
      const { left: divider } = document.querySelector('#sheet-json-drawer').getBoundingClientRect();
      const issues = [];
      const within = (outer, inner) => inner.left >= outer.left - 1 && inner.right <= outer.right + 1;
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth) issues.push('page overflow');
      for (const selector of ['#toolbar', '.sheet', '.sheet-tools']) {
        if (document.querySelector(selector).getBoundingClientRect().right > divider + 1) issues.push(selector);
      }
      for (const row of document.querySelectorAll('.skill-item, .stat-card')) {
        const bounds = row.getBoundingClientRect();
        if ([...row.querySelectorAll('button, input, .skill-stat')].some((control) => (
          !within(bounds, control.getBoundingClientRect())
        ))) issues.push(row.className);
        const label = row.querySelector('.stat-name span');
        if (label) {
          const text = document.createRange();
          text.selectNodeContents(row.querySelector('.stat-mod'));
          const modifier = text.getBoundingClientRect();
          const name = label.getBoundingClientRect();
          if (!within(bounds, name) || (
            name.right > modifier.left && name.left < modifier.right
            && name.bottom > modifier.top && name.top < modifier.bottom
          )) issues.push(label.textContent);
        }
      }
      return issues;
    });
    expect(issues, `layout at ${width}px`).toEqual([]);
  }
});

test('keeps an open JSON draft accessible after resizing below desktop width', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-desktop', 'JSON editor opens from the desktop file menu');
  await openApp(page);
  const drawer = await openJsonEditor(page);
  const editor = drawer.getByRole('textbox', { name: 'JSON brut éditable' });
  await editor.fill('{invalid');

  await page.setViewportSize({ width: 390, height: 640 });
  await expect(drawer).toBeVisible();
  await expect(editor).toHaveValue('{invalid');
  await expect(page.getByRole('button', { name: 'Fichier' })).toBeHidden();
  expect(await drawer.boundingBox()).toMatchObject({ x: 0, y: 0, width: 390, height: 640 });

  page.once('dialog', (dialog) => dialog.accept());
  await drawer.getByRole('button', { name: 'Fermer le JSON' }).click();
  await expect(drawer).toHaveCount(0);
  await expect(field(page, 'nom_personnage')).toBeVisible();
});

test('copies JSON and autosaves valid edits but leaves invalid drafts unapplied', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-desktop', 'JSON editor is desktop-only');
  await openApp(page);
  const drawer = await openJsonEditor(page);
  const editor = drawer.getByRole('textbox', { name: 'JSON brut éditable' });
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const initialJson = await editor.inputValue();
  await drawer.getByRole('button', { name: 'Copier tout' }).click();
  // The Windows clipboard turns line feeds into CRLF.
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.replaceAll('\r\n', '\n')).toBe(initialJson);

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
  await expect.poll(async () => (await readActiveCharacter(page)).nom_personnage).toBe('Kaela fermeture');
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
