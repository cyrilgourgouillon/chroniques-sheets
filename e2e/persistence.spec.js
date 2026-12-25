import {
  ANY_SCREEN, characterName, clickToolbarAction, expect, expectSaved, openApp, readActiveCharacter, rename, test,
} from './fixtures.js';
import { installLinkedFileFake } from './helpers/files.js';

test('preserves corrupt storage and asks before replacing it', ANY_SCREEN, async ({ page }) => {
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
  await expect(characterName(page)).toHaveText('Sans nom');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('perso_sheet_corrompu'))).toBe('{invalid json');
});

test('shows a persistent retry action and recovers when storage becomes writable', ANY_SCREEN, async ({ page }) => {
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
  await rename(page, 'Kaela hors quota');

  const alert = page.getByRole('alert').filter({ hasText: 'Sauvegarde impossible' });
  await expect(alert).toBeVisible();
  await expect(alert.getByRole('button', { name: 'Réessayer' })).toBeVisible();

  await page.evaluate(() => window.__setQuotaFailure(false));
  await alert.getByRole('button', { name: 'Réessayer' }).click();
  await expect(alert).toHaveCount(0);
  await expect.poll(() => readActiveCharacter(page).then((data) => data.nom_personnage)).toBe('Kaela hors quota');
});

test('updates the open sheet when another tab saves a change', ANY_SCREEN, async ({ page, context }) => {
  await openApp(page);
  const otherTab = await context.newPage();
  await otherTab.goto('./');
  await expect(characterName(otherTab)).toHaveText('Kaela');

  await rename(page, 'Kaela synchronisée');
  await expect(characterName(otherTab)).toHaveText('Kaela synchronisée', { timeout: 5_000 });
  await otherTab.close();
});

/** The file changes elsewhere at the very moment of the local edit: always before the app writes it, however slow the machine. */
const divergeOnNextInput = (page) => page.evaluate(() => {
  window.addEventListener('input', () => window.__simulateExternalEdit(), { once: true, capture: true });
});

test('links a file, then keeps the browser version on conflict', ANY_SCREEN, async ({ page }) => {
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
  await clickToolbarAction(page, 'Fichier');
  const fileDialog = page.getByRole('dialog', { name: 'Fichier' });
  await fileDialog.getByRole('button', { name: 'Lier un fichier' }).click();
  await expect(fileDialog.getByRole('button', { name: 'Délier' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(fileDialog).toHaveCount(0);
  await divergeOnNextInput(page);
  await rename(page, 'Navigateur local');
  await clickToolbarAction(page, 'Fichier');
  // The sync effect must detect the divergence instead of overwriting it.
  await expect(fileDialog.getByRole('alert')).toContainText('a été modifié ailleurs');
  await fileDialog.getByRole('button', { name: 'Garder la fiche du navigateur' }).click();
  await expect(fileDialog.getByRole('alert')).toHaveCount(0);
  const stored = await page.evaluate(() => window.__linkedFile.text);
  expect(stored).toContain('Navigateur local');
});

test('loads the external version when a linked file conflict is resolved from the file', ANY_SCREEN, async ({ page }) => {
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
  await clickToolbarAction(page, 'Fichier');
  const fileDialog = page.getByRole('dialog', { name: 'Fichier' });
  await fileDialog.getByRole('button', { name: 'Lier un fichier' }).click();
  await expect(fileDialog.getByRole('button', { name: 'Délier' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(fileDialog).toHaveCount(0);
  await divergeOnNextInput(page);
  await rename(page, 'Navigateur local');
  await clickToolbarAction(page, 'Fichier');
  await expect(fileDialog.getByRole('alert')).toContainText('a été modifié ailleurs');

  await fileDialog.getByRole('button', { name: 'Charger le fichier' }).click();
  await expect(fileDialog.getByRole('alert')).toHaveCount(0);
  await expect(characterName(page)).toHaveText('Fichier externe');
});

test('reminds of a copy once the last adventures of a character are a month old', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  const reminder = page.locator('.copy-reminder');
  await expect(reminder).toHaveCount(0);
  await expectSaved(page, { nom_personnage: 'Kaela' });
  const age = () => page.evaluate(() => {
    const collection = JSON.parse(localStorage.getItem('perso_characters'));
    Object.values(collection.characters).forEach((character) => { character.createdAt = '2025-01-01T00:00:00.000Z'; });
    localStorage.setItem('perso_characters', JSON.stringify(collection));
  });
  await age();
  await page.reload();
  await expect(reminder).toContainText('sa dernière copie remonte à plus d’un mois');
  await reminder.getByRole('button', { name: 'Plus tard' }).click();
  await expect(reminder).toHaveCount(0);
  await page.reload();
  await expect(characterName(page)).toHaveText('Kaela');
  await expect(reminder).toHaveCount(0);

  await page.evaluate(() => localStorage.removeItem('chroniques-copies'));
  await page.reload();
  const [download] = await Promise.all([page.waitForEvent('download'), reminder.getByRole('button', { name: 'Faire une copie' }).click()]);
  expect(download.suggestedFilename()).toContain('Kaela');
  await page.reload();
  await expect(characterName(page)).toHaveText('Kaela');
  await expect(reminder).toHaveCount(0);
});

test('unfolds the weapons, the features and the spells of a file from before 6.0', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  const row = { combat: 'false', replie: 'true' };
  const older = {
    metadata: { version: '5.2.0' },
    character: { identity: { characterName: 'Maraline', class: 'Magicienne' } },
    life: { level: '7' },
    weapons: [{ nom: 'Dague' }, { nom: 'Arbalète légère', ...row }],
    classFeatures: [{ titre: 'Restauration arcanique', ...row }],
    spells: { known: [{ nom: 'Bouclier', niveau: '1', ...row }] },
  };
  const open = (file) => page.locator('input[type="file"]').setInputFiles({ name: 'maraline.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  await open(older);
  await expect(characterName(page)).toHaveText('Maraline');
  await expect(page.locator('details.away')).toHaveCount(0);
  await expect(page.locator('#section-armes .card-name')).toHaveCount(2);
  await expect.poll(async () => {
    const { arme2_nom: name, ...data } = await readActiveCharacter(page);
    return [name, ...Object.keys(data).filter((key) => /_(combat|replie)$/.test(key))];
  }).toEqual(['Arbalète légère']);

  // The same file, written by a version that puts away what it is told to.
  await open({ ...older, metadata: { version: '6.0.0' } });
  await expect(page.locator('#section-armes details.away summary')).toHaveText('Rangé : Arbalète légère');
});

test('unfolds what the browser has kept since before 6.0, once', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  const keep = (updatedAt) => page.evaluate((when) => {
    const collection = JSON.parse(localStorage.getItem('perso_characters'));
    const entry = collection.characters[collection.activeCharacterId];
    Object.assign(entry, { createdAt: '2026-12-01T10:00:00.000Z', updatedAt: when });
    entry.data.arme1_combat = 'false';
    localStorage.setItem('perso_characters', JSON.stringify(collection));
  }, updatedAt);
  const away = page.locator('#section-armes details.away');
  await keep('2026-12-20T10:00:00.000Z');
  await page.reload();
  await expect(page.locator('#section-armes .card-name')).toBeVisible();
  await expect(away).toHaveCount(0);
  expect((await readActiveCharacter(page)).arme1_combat).toBeUndefined();
  // Put away since then: that was a choice.
  await keep('2026-12-23T10:00:00.000Z');
  await page.reload();
  await expect(away).toHaveCount(1);
});
