import {
  clickSheetTool, clickToolbarAction, expect, field, openApp, readActiveCharacter, rollNormally, test,
} from './fixtures.js';

/** The next dice of the page land on these values. */
async function nextRolls(page, rolls) {
  // three.js draws identifiers from Math.random: let the previous throw finish loading.
  const scene = page.locator('.dice-flight');
  if (await scene.count()) await expect(scene.locator('canvas')).toBeVisible();
  await page.evaluate((queue) => {
    const random = Math.random;
    Math.random = () => {
      const roll = queue.shift();
      if (!queue.length) Math.random = random;
      return (roll[0] - 0.5) / roll[1];
    };
  }, rolls);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
});

test('offers the damage after an attack, already critical after a natural 20, without imposing it', async ({ page }) => {
  const flash = page.locator('.dice-flash');
  const attack = page.getByRole('button', { name: 'Lancer Épée longue · attaque ou choisir un mode' });
  await nextRolls(page, [[12, 20]]);
  await rollNormally(page, attack);
  await expect(flash.getByRole('status')).toHaveText('Épée longue · attaque : 12');
  await nextRolls(page, [[5, 8]]);
  await flash.getByRole('button', { name: 'Lancer les dégâts', exact: true }).click();
  await expect(flash.getByRole('status')).toHaveText('Épée longue · dégâts : 5');
  await expect(flash.locator('.dice-follow-up')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(flash).toHaveCount(0);

  await nextRolls(page, [[20, 20]]);
  await rollNormally(page, attack);
  await nextRolls(page, [[5, 8], [7, 8]]);
  await flash.getByRole('button', { name: 'Lancer les dégâts critiques' }).click();
  await expect(flash.getByRole('status')).toHaveText('Épée longue · dégâts critiques : 12');
  await page.keyboard.press('Enter');

  await nextRolls(page, [[1, 20]]);
  await rollNormally(page, attack);
  await expect(flash.getByRole('status')).toContainText('Échec critique');
  await expect(flash.locator('.dice-follow-up')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await clickSheetTool(page, 'Lancer de dés');
  await expect(page.locator('.dice-log-count')).toHaveText('5');
});

test('throws an attack and its damage together, then completes a critical hit', async ({ page }) => {
  await clickToolbarAction(page, 'Résumé');
  const flash = page.locator('.dice-flash');
  const summary = page.getByRole('article', { name: 'Résumé de combat' });
  const both = summary.getByRole('button', { name: 'Lancer ensemble l’attaque et les dégâts de Épée longue' });
  await nextRolls(page, [[20, 20], [6, 8]]);
  await rollNormally(page, both);
  await expect(flash.locator('canvas[data-dice-count="2"]')).toBeVisible();
  await expect(flash.locator('.dice-flash-total')).toHaveText(['20', '6']);
  await expect(flash.getByRole('status')).toHaveText('Épée longue · attaque : 20, ✦ Critique ✦, Épée longue · dégâts : 6');
  await nextRolls(page, [[4, 8]]);
  await flash.getByRole('button', { name: 'Ajouter les dés du critique' }).click();
  await expect(flash.getByRole('status')).toHaveText('Épée longue · dégâts critiques : 10');
});

test('ticks death saves once the die has landed', async ({ page }) => {
  const save = page.getByRole('button', { name: 'Lancer Sauvegarde contre la mort ou choisir un mode' });
  await nextRolls(page, [[1, 20]]);
  await rollNormally(page, save);
  await expect(page.getByRole('checkbox', { name: 'Échecs 3' })).toBeChecked();
  await expect(page.getByRole('button', { name: /plus de sauvegarde à lancer/ })).toBeDisabled();
});

test('spends hit dice during a short rest', async ({ page }) => {
  await page.getByRole('button', { name: 'Repos court' }).click();
  const rest = page.getByRole('dialog', { name: /Repos court/ });
  await expect(rest.getByText('3 / 5 dés restants · 20 / 42 PV')).toBeVisible();
  await nextRolls(page, [[7, 10]]);
  await rest.getByRole('button', { name: 'Dépenser un dé (1d10+1)' }).click();
  await expect(rest.getByRole('status')).toHaveText('+8 PV');
  await expect(rest.getByText('2 / 5 dés restants · 28 / 42 PV')).toBeVisible();
  await expect(field(page, 'points_vie_actuel')).toHaveValue('28');
});

test('rolls spell attacks, kept dice and custom checks with advantage', async ({ page }) => {
  const flash = page.locator('.dice-flash');
  await nextRolls(page, [[10, 20]]);
  await rollNormally(page, page.getByRole('button', { name: 'Lancer Attaque de sort ou choisir un mode' }));
  await expect(flash.getByRole('status')).toHaveText('Attaque de sort : 13');
  await page.keyboard.press('Enter');

  await clickSheetTool(page, 'Lancer de dés');
  const tray = page.getByRole('dialog', { name: 'Lancer de dés', exact: true });
  const expression = tray.getByRole('textbox', { name: 'Jet personnalisé' });
  const roll = tray.getByRole('button', { name: 'Lancer', exact: true });
  await expression.fill('4d6kh3');
  await expect(tray.getByRole('radiogroup')).toHaveCount(0);
  await nextRolls(page, [[1, 6], [6, 6], [3, 6], [5, 6]]);
  await roll.click();
  await expect(tray.getByRole('status')).toHaveText('4d6kh3 : 14');
  await expect(tray.locator('.dice-last .roll-die.dropped')).toHaveText('1');

  await expression.fill('d20+5');
  await tray.getByRole('radio', { name: 'Avantage', exact: true }).check();
  await nextRolls(page, [[4, 20], [17, 20]]);
  await roll.click();
  await expect(tray.getByRole('status')).toHaveText('d20+5 : 22');
});

test('adds abilities to typed rolls and follows the scores of the sheet', async ({ page }) => {
  const status = page.locator('.dice-flash').getByRole('status');
  const rolls = page.locator('#section-sorts').getByRole('group', { name: 'Jets de dés' });
  await rolls.getByRole('button', { name: 'Ajouter un jet' }).click();
  const typed = rolls.getByRole('textbox', { name: 'Expression du jet 1' });
  await typed.fill('1d8+{{dext}}');
  await expect(rolls.getByText('Soit 1d8+2 avec la fiche actuelle.')).toBeVisible();
  await nextRolls(page, [[5, 8]]);
  await rolls.getByRole('button', { name: 'Lancer Bouclier · 1d8+2' }).click();
  await expect(status).toHaveText('Bouclier · 1d8+2 : 7');
  await page.keyboard.press('Enter');

  // The reference is what is saved: a new score changes the roll everywhere.
  await field(page, 'dexterite').fill('20');
  await expect(rolls.getByText('Soit 1d8+5 avec la fiche actuelle.')).toBeVisible();
  await expect(typed).toHaveValue('1d8+{{dext}}');
  await clickToolbarAction(page, 'Résumé');
  await expect(page.locator('.combat-summary').getByRole('button', { name: 'Lancer Bouclier · 1d8+5' })).toBeVisible();
  await clickToolbarAction(page, 'Fiche');
  await typed.fill('1d20+{{dex}}+{{maitrise}}');
  await expect(rolls.getByText('Soit 1d20+5+3 avec la fiche actuelle.')).toBeVisible();
  await typed.fill('1d8+{{vit}}');
  await expect(typed).toHaveAttribute('aria-invalid', 'true');
  await expect(rolls.getByText(/Nom non reconnu/)).toBeVisible();

  await clickSheetTool(page, 'Lancer de dés');
  const tray = page.getByRole('dialog', { name: 'Lancer de dés', exact: true });
  await tray.getByRole('textbox', { name: 'Jet personnalisé' }).fill('{{FOR}} + 1d6');
  await expect(tray.getByText('Soit 3 + 1d6 avec la fiche actuelle.')).toBeVisible();
  await tray.getByRole('button', { name: 'Épingler ce jet' }).click();
  await tray.getByRole('textbox', { name: 'Nom du jet favori' }).fill('Pousser');
  await tray.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect.poll(async () => (await readActiveCharacter(page)).jets_favoris).toEqual([{ expression: '{{FOR}} + 1d6', name: 'Pousser' }]);
  await nextRolls(page, [[4, 6]]);
  await tray.getByRole('button', { name: /^Pousser/ }).click();
  await expect(tray.getByRole('status')).toHaveText('Pousser : 7');
});

test('keeps dice settings in the browser and favorite rolls with the character', async ({ page }) => {
  await clickToolbarAction(page, 'Paramètres');
  await page.getByRole('slider', { name: 'Taille des dés' }).press('End');
  await page.getByRole('button', { name: 'Terminé' }).click();
  await clickSheetTool(page, 'Lancer de dés');
  const tray = page.getByRole('dialog', { name: 'Lancer de dés', exact: true });
  await tray.getByRole('textbox', { name: 'Jet personnalisé' }).fill('2d4+2');
  await tray.getByRole('button', { name: 'Épingler ce jet' }).click();
  await tray.getByRole('textbox', { name: 'Nom du jet favori' }).fill('Potion de soins');
  await tray.getByRole('button', { name: 'Enregistrer', exact: true }).click();

  await expect.poll(async () => (await readActiveCharacter(page)).jets_favoris).toEqual([{ expression: '2d4+2', name: 'Potion de soins' }]);
  expect(await readActiveCharacter(page)).not.toHaveProperty('dice_size');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('perso_preferences')).diceSize)).toBe(200);
});
