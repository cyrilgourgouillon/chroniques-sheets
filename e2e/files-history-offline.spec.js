import {
  expect, field, openApp, test,
} from './fixtures.js';

test('imports a JSON sheet, exports it, and reports invalid JSON', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Fichier' }).click();
  const fileDialog = page.getByRole('dialog', { name: 'Fichier' });
  const fileInput = page.locator('input[type="file"]');

  page.once('dialog', (dialog) => dialog.accept());
  await fileInput.setInputFiles({
    name: 'nouvelle-fiche.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ nom_personnage: 'Mira', niveau: '3' })),
  });
  await expect(field(page, 'nom_personnage')).toHaveValue('Mira');
  await expect(page.getByRole('status')).toContainText('Fichier chargé');

  const downloadPromise = page.waitForEvent('download');
  await fileDialog.getByRole('button', { name: 'Sauvegarder' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('Mira.json');

  page.once('dialog', (dialog) => dialog.accept());
  await fileInput.setInputFiles({
    name: 'invalide.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{ nope'),
  });
  await expect(page.getByRole('status')).toContainText('Fichier JSON invalide');
});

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
  await page.getByRole('button', { name: 'Fichier' }).click();
  await page.getByRole('dialog', { name: 'Fichier' }).getByRole('button', { name: 'Ouvrir l’éditeur JSON' }).click();

  const drawer = page.getByRole('complementary', { name: 'JSON de la fiche' });
  const editor = drawer.getByRole('textbox', { name: 'JSON brut éditable' });
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const initialJson = await editor.inputValue();
  await drawer.getByRole('button', { name: 'Copier tout' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(initialJson);

  await editor.fill('{invalid');
  await expect(drawer.getByRole('status')).toContainText('JSON invalide');
  await page.waitForTimeout(1100);
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');

  const editedJson = JSON.parse(initialJson);
  editedJson.character.identity.characterName = 'Kaela JSON';
  await editor.fill(JSON.stringify(editedJson, null, 2));
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela JSON');
  await expect(drawer.getByRole('status')).toContainText('Modifications enregistrées.');
  await expect(drawer).toBeVisible();
});

test('rolls back the latest field change in the history modal', async ({ page }) => {
  await openApp(page);
  await field(page, 'nom_personnage').fill('Kaela modifiée');
  await page.getByRole('button', { name: 'Historique' }).click();
  const history = page.getByRole('dialog', { name: 'Historique des actions' });
  await expect(history).toContainText('Kaela modifiée');

  await history.getByRole('button', { name: /Rollback à la version/ }).first().click();
  await history.getByRole('button', { name: /Confirmer le rollback à la version/ }).first().click();
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');
});

test('recovers from corrupt local storage instead of failing to render', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => localStorage.setItem('perso_sheet', '{invalid json'));
  await page.reload();
  await expect(page.getByText('Sans nom', { exact: true })).toBeVisible();
  await expect(page.locator('[data-view="sheet"]')).toBeVisible();
});

test('serves the app shell and lazy markdown preview offline', async ({ page, context }) => {
  await openApp(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  const cacheState = await page.evaluate(async () => {
    const shell = await caches.match(`${location.origin}/fiche-perso/`);
    const cacheNames = await caches.keys();
    const cache = cacheNames.length ? await caches.open(cacheNames[0]) : null;
    const cachedUrls = cache ? (await cache.keys()).map((request) => request.url) : [];
    return { shellStatus: shell?.status ?? null, cachedUrls };
  });
  expect(cacheState.shellStatus, 'the service worker precaches the app shell').toBe(200);
  expect(cacheState.cachedUrls.some((url) => url.includes('MarkdownPreview-') && url.endsWith('.js'))).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');

  const notes = page.locator('#section-notes textarea');
  await notes.fill('**Modifiée hors ligne**');
  await page.locator('#section-notes .markdown-toggle').click();
  await expect(page.locator('#section-notes .markdown-preview strong')).toHaveText('Modifiée hors ligne');
});

test('updates the open sheet when another tab saves a change', async ({ page, context }) => {
  await openApp(page);
  const otherTab = await context.newPage();
  await otherTab.goto('/fiche-perso/');
  await expect(otherTab.locator('[data-field="nom_personnage"]')).toHaveValue('Kaela');

  await field(page, 'nom_personnage').fill('Kaela synchronisée');
  await expect(otherTab.locator('[data-field="nom_personnage"]')).toHaveValue('Kaela synchronisée', { timeout: 5_000 });
  await otherTab.close();
});
