import {
  clickToolbarAction, expect, field, openApp, test,
} from './fixtures.js';

test('rolls back the latest field change in the history modal', async ({ page }) => {
  await openApp(page);
  await field(page, 'nom_personnage').fill('Kaela modifiée');
  await clickToolbarAction(page, 'Historique');
  const history = page.getByRole('dialog', { name: 'Historique des actions' });
  await expect(history).toContainText('Kaela modifiée');

  await history.getByRole('button', { name: /Restaurer «/ }).first().click();
  await history.getByRole('button', { name: /Confirmer le retour à/ }).first().click();
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');
});

test('keeps weapon damage edits in one history action', async ({ page }) => {
  await openApp(page);
  await field(page, 'arme1_degats_de').fill('2d6');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(page.locator('main')).not.toHaveAttribute('data-toolbar-hidden', 'true');
  await clickToolbarAction(page, 'Historique');
  const history = page.getByRole('dialog', { name: 'Historique des actions' });

  await expect(history.locator('.history-entry')).toHaveCount(1);
  await expect(history.locator('.history-entry').first()).toContainText('degats de');
  await expect(history.locator('.history-entry').first()).toContainText('degats');
});

test('merges rapid edits and rolls back to the state before the group', async ({ page }) => {
  await openApp(page);

  const name = field(page, 'nom_personnage');
  await name.selectText();
  await name.press('ArrowRight');
  await name.pressSequentially(' la Rouge 12');
  await clickToolbarAction(page, 'Historique');
  const history = page.getByRole('dialog', { name: 'Historique des actions' });

  await expect(history.locator('.history-entry')).toHaveCount(1);
  await expect(history.locator('.history-entry').first()).toContainText('Kaela la Rouge 12');

  await history.getByRole('button', { name: /Restaurer «/ }).click();
  await history.getByRole('button', { name: /Confirmer le retour à/ }).click();
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');
});
