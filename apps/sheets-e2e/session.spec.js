import {
  ANY_SCREEN, clickToolbarAction, expect, openApp, test,
} from './fixtures.js';
import { runCommand } from './helpers/commands.js';
import { nextRolls, rollNormally } from './helpers/dice.js';

const card = (page) => page.getByRole('dialog', { name: 'Bilan de séance' }).getByRole('img');

test('tells the session on a card, without what was undone, and starts over', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await clickToolbarAction(page, 'Bilan de séance');
  await expect(page.getByRole('dialog', { name: 'Bilan de séance' })).toContainText('Rien à raconter pour l’instant');
  await page.keyboard.press('Escape');

  await nextRolls(page, [[20, 20], [7, 8]]);
  await rollNormally(page.getByRole('button', { name: 'Lancer ensemble l’attaque et les dégâts de Épée longue' }));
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

test('tells everything since the first roll, what an advantage saved included', ANY_SCREEN, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await clickToolbarAction(page, 'Bilan de séance');
  await page.getByRole('button', { name: 'Statistiques complètes' }).click();
  const block = page.getByRole('dialog', { name: 'Statistiques complètes' });
  await expect(block).toContainText('Le compte commence à votre prochain lancer.');
  await expect(block).toContainText('Aucun d20 lancé pour l’instant.');
  // Nobody is told that there is something to find before they have found anything.
  await expect(block.getByRole('heading', { name: 'Découvertes' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await nextRolls(page, [[1, 20], [20, 20]]);
  await runCommand(page, '2d20kh1');
  await page.keyboard.press('Enter');
  await nextRolls(page, [[3, 6], [4, 6]]);
  await runCommand(page, '2d6');
  await page.keyboard.press('Enter');

  // It outlives the page, and the session.
  await page.reload();
  await clickToolbarAction(page, 'Bilan de séance');
  await page.getByRole('button', { name: 'Repartir de zéro' }).click();
  await page.getByRole('button', { name: 'Effacer ce bilan ?' }).click();
  await page.getByRole('button', { name: 'Statistiques complètes' }).click();
  const fact = (name) => block.getByRole('term').filter({ hasText: new RegExp(`^${name}$`) }).locator('xpath=..').getByRole('definition');
  await expect(fact('Dés lancés')).toHaveText('4');
  await expect(fact('Points additionnés')).toHaveText('28');
  // Not even as high as a mug: in centimetres.
  await expect(block).toContainText(/Empilés, ces dés feraient 8 cm\s: la taille d’une fiole\./);
  await expect(fact('Avantage\\s?: 1 sauvé par un 20')).toHaveText('1 1 sur 200');
  await expect(fact('Désavantage\\s?: 20 gâché par un 1')).toHaveText('0 1 sur 200');
  await expect(block.getByRole('row', { name: /^d6/ })).toContainText('3,5');
  await expect(block.getByRole('table', { name: 'Nombre de fois que chaque face est sortie' }).getByRole('row', { name: '20 1', exact: true })).toHaveCount(1);

  await block.getByRole('button', { name: 'Repartir de zéro' }).click();
  await block.getByRole('button', { name: /Tout remettre à zéro/ }).click();
  await expect(fact('Dés lancés')).toHaveText('0');
  await block.getByRole('button', { name: 'Bilan de séance' }).click();
  await expect(page.getByRole('dialog', { name: 'Bilan de séance' })).toBeVisible();
});
