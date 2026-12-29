import {
  ANY_SCREEN, expect, openApp, openChapter, openDice, openSettings, test,
} from './fixtures.js';
import { runCommand } from './helpers/commands.js';
import { keepResults, nextRolls, rollNormally } from './helpers/dice.js';

const flash = (page) => page.locator('.dice-flash');
const announced = (page) => flash(page).getByRole('status');
/** A die that has stopped. It has to show: a click on what hides it would fail. */
const die = (page, name) => flash(page).getByRole('button', { name: `Relancer le ${name}` });
const both = (page) => page.getByRole('button', { name: 'Lancer ensemble l’attaque et les dégâts de Épée longue' });

/** Clicks a die, or taps it, for it to fall on this. */
async function reroll(page, name, ...faces) {
  await nextRolls(page, faces);
  await die(page, name).click();
}

test('throws again the die that is clicked, among the others, and counts a single roll', async ({ page }) => {
  await openApp(page);
  await keepResults(page, 3200, 4560, 4600, 6000);
  await nextRolls(page, [[12, 20], [1, 8]]);
  await rollNormally(both(page));
  await expect(announced(page)).toHaveText('Épée longue · attaque : 18, Épée longue · dégâts : 4', { timeout: 30_000 });

  await reroll(page, 'd8 (1)', [7, 8]);
  // It is in the air: nothing says yet what it gives.
  await expect(announced(page)).toHaveText('');
  await expect(flash(page).locator('.dice-again')).toHaveCount(0);
  await expect(announced(page)).toHaveText('Épée longue · attaque : 18, Épée longue · dégâts : 10', { timeout: 30_000 });
  // What it showed before stays on the card, faded.
  await expect(flash(page).locator('.fallen-die')).toHaveText(['12', '1', '7']);
  await expect(flash(page).locator('.fallen-die[data-dropped]')).toHaveText('1');
  await expect(flash(page).locator('canvas')).toHaveAttribute('data-dice-count', '2');
  await expect(die(page, 'd20 (12)')).toBeVisible();
  const result = flash(page).locator('.result-card');
  const title = await result.locator('header').innerText();
  const totals = await result.locator('.dice-flash-total').allTextContents();
  await page.keyboard.press('Enter');
  await expect(flash(page)).toHaveCount(0);

  const tray = await openDice(page);
  await expect(tray.locator('.tray-log summary b')).toHaveText('1');
  const latest = tray.locator('.tray-last .result-card');
  await expect(latest.locator('header')).toHaveText(title);
  await expect(latest.locator('.dice-flash-total')).toHaveText(totals);
  await expect(latest.locator('.fallen-die')).toHaveText(['12', '1', '7']);
  await expect(latest.locator('.fallen-die[data-dropped]')).toHaveText('1');
});

test('a natural 1 that is thrown again takes its storm away, and a 20 brings its own', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  await keepResults(page, 3200, 4560, 4600, 6000);
  const canvas = flash(page).locator('canvas');
  await nextRolls(page, [[1, 20]]);
  await rollNormally(page.getByRole('button', { name: 'Lancer Initiative, +2' }));
  await expect(flash(page)).toHaveAttribute('data-critique', 'echec', { timeout: 30_000 });
  await expect(canvas).toHaveAttribute('data-critical-effect', 'gems-failure');
  await reroll(page, 'd20 (1)', [9, 20]);
  await expect(announced(page)).toHaveText('Initiative : 11', { timeout: 30_000 });
  await expect(canvas).not.toHaveAttribute('data-critical-effect');
  await expect(page.locator('.dice-backdrop')).not.toHaveAttribute('data-critique');
  await reroll(page, 'd20 (9)', [20, 20]);
  await expect(announced(page)).toHaveText('Initiative : 22, Critique', { timeout: 30_000 });
  await expect(canvas).toHaveAttribute('data-critical-effect', 'gems');
});

test('waits while the mouse is on a die, under a white halo, then goes away', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  // The result stays for long enough to be reached, on a busy machine, then for a moment.
  await page.evaluate(() => {
    const { setTimeout: schedule } = window;
    const holds = [2600];
    window.setTimeout = (callback, delay, ...rest) => schedule(callback, delay === 4600 ? holds.shift() ?? 500 : delay, ...rest);
  });
  await nextRolls(page, [[3, 6]]);
  await runCommand(page, 'd6');
  await die(page, 'd6 (3)').waitFor({ timeout: 30_000 });
  const box = await die(page, 'd6 (3)').boundingBox();
  await page.mouse.move(box.x + 4, box.y + box.height / 2);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 3 });
  await expect(flash(page)).toHaveAttribute('data-held', 'true');
  await expect(die(page, 'd6 (3)')).toHaveCSS('cursor', 'pointer');
  await page.waitForTimeout(2700);
  await expect(die(page, 'd6 (3)')).toBeVisible();
  await page.mouse.move(2, 2);
  await expect(flash(page)).toHaveCount(0);
});

test('nothing of the sheet is clicked for as long as the dice are there', async ({ page }) => {
  await openApp(page);
  await keepResults(page, 3200, 4600, 6000);
  const fight = page.locator('.rests button').first();
  await openChapter(page, 'Combat');
  await fight.scrollIntoViewIfNeeded();
  const { x, y } = await fight.boundingBox();
  await nextRolls(page, [[3, 6]]);
  await runCommand(page, 'd6');
  await expect(page.locator('.dice-backdrop')).toBeVisible();
  // In the air already: the click only puts the dice away.
  await page.mouse.click(x + 6, y + 6);
  await expect(flash(page)).toHaveCount(0);
  await expect(page.locator('.turn')).toHaveCount(0);
  await fight.click();
  await expect(page.locator('.turn')).toHaveCount(1);
});

test('the small dice of the result do the same, and light up the one they stand for', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  await keepResults(page, 3200, 4600, 6000);
  await nextRolls(page, [[2, 6], [5, 6]]);
  await runCommand(page, '2d6');
  const small = flash(page).locator('button.fallen-die');
  await expect(small).toHaveText(['2', '5'], { timeout: 30_000 });
  const box = await small.first().boundingBox();
  await page.mouse.move(box.x + 3, box.y + 10);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 3 });
  await expect(flash(page)).toHaveAttribute('data-held', 'true');
  await nextRolls(page, [[6, 6]]);
  await small.first().click();
  await expect(announced(page)).toHaveText('2d6 : 11', { timeout: 30_000 });
  await expect(small).toHaveText(['6', '5']);
});

test.describe('without waiting for the dice', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openApp(page);
    await keepResults(page, 3200, 4600, 6000);
  });

  test('an attack that hits at last brings its damage, and one that misses takes it away', ANY_SCREEN, async ({ page }) => {
    await nextRolls(page, [[4, 20]]);
    await runCommand(page, 'épée ca 15');
    await expect(announced(page)).toHaveText('Épée longue · attaque : 10, Raté');
    await reroll(page, 'd20 (4)', [12, 20]);
    await expect(announced(page)).toHaveText('Épée longue · attaque : 18, Touché');
    await page.keyboard.press('Enter');

    await nextRolls(page, [[4, 20], [12, 20], [6, 8]]);
    await runCommand(page, 'épée x2 ca 15');
    await expect(announced(page)).toHaveText('Épée longue · attaque × 2 : 10, Raté ; 18, Touché, 9 dégâts');
    await reroll(page, 'd20 (4)', [13, 20], [2, 8]);
    await expect(announced(page)).toHaveText('Épée longue · attaque × 2 : 19, Touché, 5 dégâts ; 18, Touché, 9 dégâts');
    // Each line has the dice of its damage as well.
    const lines = flash(page).locator('.strikes li');
    await expect(lines.first().locator('button.fallen-die')).toHaveText(['13', '2']);
    await nextRolls(page, [[8, 8]]);
    await lines.first().locator('button.fallen-die').last().click();
    await expect(lines.first().locator('strong')).toHaveText(['19', '11']);
    await expect(flash(page).locator('canvas')).toHaveAttribute('data-dice-count', '4');
    await reroll(page, 'd20 (12)', [2, 20]);
    await expect(announced(page)).toHaveText('Épée longue · attaque × 2 : 19, Touché, 11 dégâts ; 8, Raté');
    // The dice of the damage lie there, but there is nothing to do with them any more.
    await expect(flash(page).locator('.dice-again')).toHaveCount(3);
  });

  test('works from the keyboard, on a d100, and after an advantage remembered too late', async ({ page }) => {
    await nextRolls(page, [[4, 100]]);
    await runCommand(page, '1d100');
    await expect(die(page, 'd100 (4)')).toHaveCount(2);
    await nextRolls(page, [[87, 100]]);
    await die(page, 'd100 (4)').first().press('Enter');
    await expect(announced(page)).toHaveText('1d100 : 87');
    await page.keyboard.press('Enter');
    await expect(flash(page)).toHaveCount(0);

    await openChapter(page, 'Tests');
    await nextRolls(page, [[7, 20]]);
    await rollNormally(page.getByRole('button', { name: 'Lancer Force · test, +3' }));
    await nextRolls(page, [[2, 20]]);
    await flash(page).getByRole('button', { name: 'J’avais l’avantage : lancer le second d20' }).click();
    await expect(announced(page)).toHaveText('Force · test : 10');
    await reroll(page, 'd20 (2)', [16, 20]);
    await expect(announced(page)).toHaveText('Force · test : 19');
    // The first d20 is no longer on the table. The result still has it, and it comes back.
    await nextRolls(page, [[18, 20]]);
    await flash(page).locator('button.fallen-die').first().click();
    await expect(announced(page)).toHaveText('Force · test : 21');
    await expect(flash(page).locator('canvas')).toHaveAttribute('data-dice-count', '2');
  });

  test('without dice on the table, those of the result are the ones to pick, and so are those of the latest roll', ANY_SCREEN, async ({ page }) => {
    // Ready before the setting puts them away: see `nextRolls`.
    await page.waitForFunction(() => performance.getEntriesByName('dice-ready').length > 0);
    await openSettings(page, 'Lancers');
    await page.getByRole('switch', { name: /^Animer les dés/ }).press('Space');
    await page.getByRole('button', { name: 'Terminé' }).click();
    await nextRolls(page, [[3, 20]]);
    await runCommand(page, 'd20');
    // Alone, it says no more than the total, but it has to be there.
    await nextRolls(page, [[14, 20]]);
    await die(page, 'd20 (3)').press('Enter');
    await expect(announced(page)).toHaveText('d20 : 14');
    await page.keyboard.press('Enter');
    await expect(flash(page)).toHaveCount(0);

    const tray = await openDice(page);
    await nextRolls(page, [[9, 20]]);
    await tray.locator('.tray-last').getByRole('button', { name: 'Relancer le d20 (14)' }).click();
    await expect(tray.locator('.tray-last strong')).toHaveText('9');
    await expect(tray.locator('.tray-last .fallen-die')).toHaveText(['3', '14', '9']);
    await expect(tray.locator('.tray-log summary b')).toHaveText('1');
  });

  test('leaves alone a roll that has already changed the sheet', ANY_SCREEN, async ({ page }) => {
    const life = page.getByRole('group', { name: 'Points de vie' });
    await life.getByRole('textbox', { name: 'Points de vie à retirer ou à rendre' }).fill('99');
    await life.getByRole('button', { name: 'Dégâts' }).click();
    await nextRolls(page, [[1, 20]]);
    await rollNormally(page.locator('.death-roll'));
    await expect(announced(page)).toContainText('Sauvegarde contre la mort : 1');
    await expect(flash(page).locator('.dice-again, button.fallen-die')).toHaveCount(0);
  });

  test('a die thrown by hand is thrown again by itself', ANY_SCREEN, async ({ page }) => {
    await openSettings(page, 'Lancers');
    await page.getByRole('switch', { name: 'Lancer les dés à la main' }).check();
    await page.getByRole('button', { name: 'Terminé' }).click();
    await nextRolls(page, [[2, 6]]);
    await runCommand(page, 'd6');
    const table = page.getByRole('dialog', { name: 'Lancer les dés à la main' });
    await table.locator('.dice-manual-die').press('Space');
    await reroll(page, 'd6 (2)', [5, 6]);
    await expect(table.locator('.dice-manual-die')).toHaveCount(0);
    await expect(table.locator('.dice-flash-total')).toHaveText('5');
    await page.keyboard.press('Escape');
    await expect(table).toHaveCount(0);
    const tray = await openDice(page);
    await expect(tray.locator('.tray-last')).toContainText('5');
  });
});
