import {
  expect, field, openApp, readActiveCharacter, test,
} from './fixtures.js';
import { installLinkedFileFake } from './helpers/files.js';

test('imports a JSON sheet, exports it, and reports invalid JSON', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Fichier' }).click();
  const fileDialog = page.getByRole('dialog', { name: 'Fichier' });
  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles({
    name: 'nouvelle-fiche.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ nom_personnage: 'Mira', niveau: '3' })),
  });
  await expect(field(page, 'nom_personnage')).toHaveValue('Mira');
  await expect(page.getByRole('status')).toContainText('Fichier chargé');

  await page.getByRole('button', { name: 'Fichier' }).click();
  const downloadPromise = page.waitForEvent('download');
  await fileDialog.getByRole('button', { name: 'Sauvegarder' }).click();
  await fileDialog.getByRole('button', { name: 'Exporter le personnage', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('Mira.json');

  await fileInput.setInputFiles({
    name: 'invalide.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{ nope'),
  });
  await expect(page.getByRole('status')).toContainText('Fichier de personnage invalide');
});

test('imports spent, short-rest and innate class features from an older JSON file', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Fichier' }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: 'fiche-4.1.4.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      metadata: { version: '4.1.4', formatVersion: '2.0' },
      character: { identity: { characterName: 'Mira' } },
      classFeatures: [
        { titre: 'Fougue', description: 'Action bonus', utilisee: 'true', repos_court: 'true', combat: 'true' },
        { titre: 'Évasion', innee: 'true' },
      ],
    })),
  });

  await expect(field(page, 'nom_personnage')).toHaveValue('Mira');
  const counter = page.getByRole('group', { name: 'Usages · Fougue' });
  await expect(counter).toContainText('0 / 1');
  await expect(counter.getByRole('button', { name: 'Utiliser Fougue' })).toBeDisabled();
  await expect(page.getByRole('textbox', { name: 'Description de la capacité 1' })).toHaveValue('Action bonus');
  await expect(page.getByRole('combobox', { name: 'Type de capacité 2' })).toHaveValue('true');
  await expect(page.getByRole('group', { name: 'Usages · Évasion' })).toHaveCount(0);

  await page.getByRole('button', { name: /Repos long/ }).click();
  await page.getByRole('dialog', { name: /Repos long/ }).getByRole('button', { name: 'Confirmer le repos' }).click();
  await expect(counter).toContainText('1 / 1');
  await page.reload();
  await expect(counter).toContainText('1 / 1');
});

test('preserves corrupt storage and asks before replacing it', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => {
    localStorage.removeItem('perso_characters');
    localStorage.setItem('perso_sheet', '{invalid json');
  });
  await page.reload();

  const recovery = page.getByRole('dialog', { name: 'Sauvegarde illisible' });
  await expect(recovery).toBeVisible();
  await expect(recovery).toContainText('données brutes');
  expect(await page.evaluate(() => localStorage.getItem('perso_sheet'))).toBe('{invalid json');
  expect(await page.evaluate(() => localStorage.getItem('perso_sheet_corrompu'))).toBe('{invalid json');

  // Closing the browser dialog must not silently discard the recovery choice.
  await page.keyboard.press('Escape');
  await expect(recovery).toBeVisible();

  const downloadPromise = page.waitForEvent('download');
  await recovery.getByRole('button', { name: 'Télécharger la sauvegarde brute' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('fiche-secours.json');
  expect(await download.path()).toBeTruthy();

  page.once('dialog', (dialog) => dialog.accept());
  await recovery.getByRole('button', { name: 'Repartir sur une fiche vierge' }).click();
  await expect(recovery).toHaveCount(0);
  await expect(page.locator('[data-view="sheet"]')).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('perso_sheet_corrompu'))).toBe('{invalid json');
});

test('shows a persistent retry action and recovers when storage becomes writable', async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    let fail = false;
    window.__setQuotaFailure = (value) => { fail = value; };
    Storage.prototype.setItem = function setItem(key, value) {
      if (fail && key === 'perso_characters') throw new DOMException('Quota exceeded', 'QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  await openApp(page);
  await page.evaluate(() => window.__setQuotaFailure(true));
  await field(page, 'nom_personnage').fill('Kaela hors quota');

  const alert = page.getByRole('alert').filter({ hasText: 'Sauvegarde impossible' });
  await expect(alert).toBeVisible();
  await expect(alert.getByRole('button', { name: 'Réessayer' })).toBeVisible();

  await page.evaluate(() => window.__setQuotaFailure(false));
  await alert.getByRole('button', { name: 'Réessayer' }).click();
  await expect(alert).toHaveCount(0);
  await expect.poll(() => readActiveCharacter(page).then((data) => data.nom_personnage)).toBe('Kaela hors quota');
});

test('updates the open sheet when another tab saves a change', async ({ page, context }) => {
  await openApp(page);
  const otherTab = await context.newPage();
  await otherTab.goto('./');
  await expect(otherTab.locator('[data-field="nom_personnage"]')).toHaveValue('Kaela');

  await field(page, 'nom_personnage').fill('Kaela synchronisée');
  await expect(otherTab.locator('[data-field="nom_personnage"]')).toHaveValue('Kaela synchronisée', { timeout: 5_000 });
  await otherTab.close();
});

test('links a file, then keeps the browser version on conflict', async ({ page }) => {
  await page.addInitScript(installLinkedFileFake, {
    fileName: 'kaela.json',
    sheet: { nom_personnage: 'Fichier lié' },
  });
  await page.addInitScript(() => {
    window.__simulateExternalEdit = () => {
      window.__linkedFile.text = JSON.stringify({
        metadata: { name: 'Fichier externe', version: '2.0' },
        character: { identity: { name: '', characterName: 'Fichier externe' } },
        life: { level: '' },
      });
      window.__linkedFile.modified += 1;
    };
  });

  await openApp(page);
  await page.getByRole('button', { name: 'Fichier' }).click();
  const fileDialog = page.getByRole('dialog', { name: 'Fichier' });
  await fileDialog.getByRole('button', { name: 'Lier un fichier' }).click();
  await expect(fileDialog.getByRole('button', { name: 'Délier' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(fileDialog).toHaveCount(0);
  await field(page, 'nom_personnage').fill('Navigateur local');
  // Diverge the file after the local edit, before the 300 ms sync check.
  await page.evaluate(() => window.__simulateExternalEdit());
  await page.getByRole('button', { name: 'Fichier' }).click();
  // The sync effect must detect the divergence instead of overwriting it.
  await expect(fileDialog.getByRole('alert')).toContainText('a été modifié ailleurs');
  await fileDialog.getByRole('button', { name: 'Garder la fiche du navigateur' }).click();
  await expect(fileDialog.getByRole('alert')).toHaveCount(0);
  const stored = await page.evaluate(() => window.__linkedFile.text);
  expect(stored).toContain('Navigateur local');
});

test('loads the external version when a linked file conflict is resolved from the file', async ({ page }) => {
  await page.addInitScript(installLinkedFileFake, {
    fileName: 'kaela.json',
    sheet: { nom_personnage: 'Externe' },
  });
  await page.addInitScript(() => {
    window.__simulateExternalEdit = () => {
      window.__linkedFile.text = JSON.stringify({
        metadata: { name: 'Fichier externe', version: '2.0' },
        character: { identity: { name: '', characterName: 'Fichier externe' } },
        life: { level: '' },
      });
      window.__linkedFile.modified += 1;
    };
  });

  await openApp(page);
  await page.getByRole('button', { name: 'Fichier' }).click();
  const fileDialog = page.getByRole('dialog', { name: 'Fichier' });
  await fileDialog.getByRole('button', { name: 'Lier un fichier' }).click();
  await expect(fileDialog.getByRole('button', { name: 'Délier' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(fileDialog).toHaveCount(0);
  await field(page, 'nom_personnage').fill('Navigateur local');
  // The write effect compares the file and local edits after its debounce.
  await page.evaluate(() => window.__simulateExternalEdit());
  await page.getByRole('button', { name: 'Fichier' }).click();
  await expect(fileDialog.getByRole('alert')).toContainText('a été modifié ailleurs');

  await fileDialog.getByRole('button', { name: 'Charger le fichier' }).click();
  await expect(fileDialog.getByRole('alert')).toHaveCount(0);
  await expect(field(page, 'nom_personnage')).toHaveValue('Fichier externe');
});
