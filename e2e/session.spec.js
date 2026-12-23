import {
  clickToolbarAction, expect, openApp, test,
} from './fixtures.js';
import { runCommand } from './helpers/commands.js';
import { nextRolls } from './helpers/dice.js';

const card = (page) => page.getByRole('dialog', { name: 'Bilan de séance' }).getByRole('img');

test('tells the session on a card, without what was undone, and starts over', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await clickToolbarAction(page, 'Bilan de séance');
  await expect(page.getByRole('dialog', { name: 'Bilan de séance' })).toContainText('Rien à raconter pour l’instant');
  await page.keyboard.press('Escape');

  await nextRolls(page, [[20, 20], [7, 8]]);
  await page.getByRole('button', { name: 'Lancer ensemble l’attaque et les dégâts de Épée longue' }).click();
  await page.keyboard.press('Enter');
  await runCommand(page, '-9');
  await runCommand(page, '+4 po');
  await page.getByRole('button', { name: 'Annuler la dernière modification' }).click();

  // It outlives the page.
  await page.reload();
  await clickToolbarAction(page, 'Bilan de séance');
  await expect(card(page)).toHaveAccessibleName(/20 naturel : 1, 1 naturel : 0, Plus gros coup : 10, dégâts infligés : 10, dégâts encaissés : 9/);
  await expect(card(page)).not.toHaveAccessibleName(/PO/);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger', exact: true }).click();
  expect((await download).suggestedFilename()).toBe('bilan-Kaela.png');

  await page.getByRole('button', { name: 'Repartir de zéro' }).click();
  await page.getByRole('button', { name: 'Effacer ce bilan ?' }).click();
  await expect(page.getByRole('dialog', { name: 'Bilan de séance' })).toContainText('Rien à raconter pour l’instant');
});
