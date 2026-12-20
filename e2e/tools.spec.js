import {
  clickSheetTool, clickToolbarAction, expect, field, openApp, rollNormally, test,
} from './fixtures.js';
import { runCommand } from './helpers/commands.js';

async function colouredDice(canvas) {
  return canvas.evaluate((surface) => {
    const { width, height } = surface;
    const { data } = surface.getContext('2d').getImageData(0, 0, width, height);
    let left = width;
    let right = 0;
    const coloured = [];
    for (let index = 0; index < data.length; index += 4) {
      if (data[index + 3] !== 255) continue;
      const x = (index / 4) % width;
      left = Math.min(left, x);
      right = Math.max(right, x);
      if (data[index] - data[index + 2] > 30) coloured.push(x);
    }
    const halfway = (left + right) / 2;
    return [coloured.some((x) => x < halfway), coloured.some((x) => x >= halfway)];
  });
}

test('pins a named roll, restores it across reloads and removes it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  const openTray = () => clickSheetTool(page, 'Lancer de dés');
  const tray = page.getByRole('dialog', { name: 'Lancer de dés' });
  const expression = tray.getByRole('textbox', { name: 'Jet personnalisé' });
  const pin = tray.getByRole('button', { name: 'Épingler ce jet' });
  const favorite = tray.getByRole('button', { name: 'Potion de soins 2d4+2' });

  await openTray();
  await expect(pin).toBeDisabled();
  await expression.fill('2d4+2');
  await pin.click();
  const name = tray.getByRole('textbox', { name: 'Nom du jet favori' });
  await expect(name).toBeFocused();
  await name.fill('Potion de soins');
  await tray.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(favorite).toBeVisible();
  await expect(tray.getByRole('status')).toBeEmpty();

  await page.reload();
  await openTray();
  await page.evaluate(() => { Math.random = () => 0.5; });
  await favorite.click();
  await expect(tray.getByRole('status')).toHaveText('Potion de soins : 8');
  await tray.getByRole('button', { name: 'Retirer Potion de soins (2d4+2) des favoris' }).click();
  await page.reload();
  await openTray();
  await expect(favorite).toHaveCount(0);
});

test('rolls a mix of dice with shaped results and rejects invalid expressions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await clickSheetTool(page, 'Lancer de dés');
  const diceDialog = page.getByRole('dialog', { name: 'Lancer de dés' });
  const expression = diceDialog.getByRole('textbox', { name: 'Jet personnalisé' });
  const roll = diceDialog.getByRole('button', { name: 'Lancer', exact: true });

  await expect(roll).toBeDisabled();
  await expression.fill('12d6+9d8');
  await expect(roll).toBeDisabled();
  await expect(expression).toHaveAccessibleDescription('Maximum 20 dés par jet.');
  await expression.fill('2d6+d8+d20+3');
  await expect(roll).toBeEnabled();
  await roll.click();
  const result = diceDialog.locator('.dice-last');
  await expect(result.locator('.roll-label')).toHaveText('2d6+d8+d20+3');
  await expect(result.locator('.roll-modifier')).toHaveText('+3');
  await expect(result.locator('.roll-die.die-d6')).toHaveCount(2);
  await expect(result.locator('.roll-die.die-d8')).toHaveCount(1);
  const d20 = result.locator('.roll-die.die-d20');
  await expect(d20).toBeVisible();
  await expect(d20).toHaveCSS('clip-path', 'polygon(50% 0px, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)');
  const flash = page.locator('.dice-flash');
  await expect(flash.locator('canvas')).toHaveCount(0);
  await expect(page.locator('.dice-backdrop')).toHaveCount(0);
  const dice = await result.locator('.roll-die').allInnerTexts();
  expect(dice).toHaveLength(4);
  const values = dice.map(Number);
  values.forEach((value, index) => {
    expect(value).toBeGreaterThanOrEqual(1);
    expect(value).toBeLessThanOrEqual([6, 6, 8, 20][index]);
  });
  const total = String(values.reduce((sum, value) => sum + value, 3));
  await expect(result.locator('.roll-total')).toHaveText(total);
  await expect(flash.locator('.dice-flash-total')).toHaveText(total);
});

test('rerolls the same dice and clears the tray history', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  const launcher = page.getByRole('button', { name: 'Lancer de dés' });
  await clickSheetTool(page, 'Lancer de dés');
  const tray = page.getByRole('dialog', { name: 'Lancer de dés' });
  const result = tray.locator('.dice-last');
  const history = tray.locator('.dice-log');

  await page.evaluate(() => { Math.random = () => 0.999; });
  await tray.getByRole('button', { name: 'Lancer un d20' }).click();
  await expect(result).toContainText('Critique');
  await expect(tray.getByRole('status')).toContainText('1d20 : 20');
  await page.evaluate(() => { Math.random = () => 0; });
  await tray.getByRole('button', { name: 'Relancer', exact: true }).click();
  await expect(result).toContainText('Échec critique');
  await expect(tray.getByRole('status')).toContainText('1d20 : 1');

  const disclosure = history.locator('summary');
  await disclosure.click();
  await expect(history.getByRole('listitem')).toHaveCount(2);
  await history.getByRole('button', { name: 'Effacer l’historique' }).click();
  await expect(disclosure).toBeFocused();
  await expect(disclosure).toContainText('0');
  await expect(tray.getByText('Choisissez un dé pour lancer.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tray).toHaveCount(0);
  await expect(launcher).toBeFocused();
});

test('shows Pixi confetti for a natural 20 and full-screen rain for a natural 1 from the sheet', async ({ page }, testInfo) => {
  await openApp(page);
  const check = page.getByRole('button', { name: /Force.*Sauvegarde/ });
  const flash = page.locator('.dice-flash');
  const title = flash.locator('.dice-critical-title');

  const setNextRoll = (value) => page.evaluate((next) => {
    const random = Math.random;
    Math.random = () => {
      Math.random = random;
      return next;
    };
  }, value);

  await setNextRoll(0.999);
  await rollNormally(page, check);
  const canvas = flash.locator('.dice-flight[data-sides="20"] canvas');
  await expect(canvas).toBeVisible();
  await expect(flash).toHaveAttribute('data-settled', 'false');
  await expect(title).toHaveCount(0);
  await expect(canvas).not.toHaveAttribute('data-critical-effect');
  await expect(flash).toHaveAttribute('data-critique', 'reussite');
  await expect(title).toHaveText('Coup critique');
  await expect(title).toHaveCSS('animation-name', 'dice-critical-hit');
  await expect(flash.getByRole('status')).toContainText(': 26');
  await expect(canvas).toHaveAttribute('data-critical-effect', 'confetti');
  await expect.poll(() => canvas.evaluate((surface) => {
    const pixels = surface.getContext('2d').getImageData(0, 0, surface.width, surface.height).data;
    const confetti = new Set([0xf87186, 0x4dd6a0, 0xb78aff, 0x61ccfa]);
    const found = new Set();
    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index + 3] !== 255) continue;
      const color = (pixels[index] * 0x10000) + (pixels[index + 1] * 0x100) + pixels[index + 2];
      if (confetti.has(color)) found.add(color);
      if (found.size >= 2) return true;
    }
    return false;
  })).toBe(true);
  await expect(page.locator('.dice-backdrop[data-critique="reussite"]')).toBeVisible();
  await page.waitForTimeout(450);
  await page.screenshot({ path: testInfo.outputPath('critical-success.png') });
  await expect(flash).toHaveCount(0);

  await setNextRoll(0);
  await rollNormally(page, check);
  await expect(flash).toHaveAttribute('data-critique', 'echec');
  await expect(title).toHaveText('Échec critique');
  await expect(title).toHaveCSS('animation-name', 'dice-critical-failure');
  await expect(flash.getByRole('status')).toContainText(': 7');
  await expect(canvas).toHaveAttribute('data-critical-effect', 'rain');
  await expect(page.locator('.dice-backdrop[data-critique="echec"]')).toHaveCSS(
    'backdrop-filter',
    'grayscale(1) brightness(0.35)',
  );
  await expect.poll(() => canvas.evaluate((surface) => {
    const { width, height } = surface;
    const context = surface.getContext('2d');
    const cornerWidth = Math.floor(width / 4);
    const cornerHeight = Math.floor(height / 4);
    return [0, width - cornerWidth].flatMap((x) => [0, height - cornerHeight].map((y) => {
      const { data } = context.getImageData(x, y, cornerWidth, cornerHeight);
      return data.some((alpha, index) => index % 4 === 3 && alpha > 0);
    }));
  })).toEqual([true, true, true, true]);
  await page.screenshot({ path: testInfo.outputPath('critical-failure.png') });
});

for (const [natural, effect, title] of [
  [20, 'confetti', 'Coup critique'],
  [1, 'rain', 'Échec critique'],
]) {
  test(`finishes a hand-thrown natural ${natural} and dismisses its ${effect}`, async ({ page }) => {
    await openApp(page);
    await clickToolbarAction(page, 'Paramètres');
    await page.getByRole('checkbox', { name: 'Lancer les dés à la main' }).check();
    await page.getByRole('button', { name: 'Terminé' }).click();
    await clickSheetTool(page, 'Lancer de dés');
    const tray = page.getByRole('dialog', { name: 'Lancer de dés', exact: true });
    await page.evaluate((value) => {
      const random = Math.random;
      Math.random = () => {
        Math.random = random;
        return (value - 0.5) / 20;
      };
    }, natural);
    await tray.getByRole('button', { name: 'Lancer un d20', exact: true }).click();

    const table = page.getByRole('dialog', { name: 'Lancer les dés à la main' });
    const canvas = table.locator('canvas');
    const die = table.getByRole('button', { name: 'Lancer un d20', exact: true });
    await expect(canvas).not.toHaveAttribute('data-critical-effect');
    await die.press('Enter');
    await expect(canvas).toHaveAttribute('data-critical-effect', effect);
    await expect(table.getByText(title, { exact: true })).toBeVisible();
    await expect(table.locator('.dice-flash-total')).toHaveText(String(natural));
    await expect(table).toHaveCount(0);
    await expect(tray.locator('.dice-log-count')).toHaveText('1');
  });
}

test('shows critical titles with reduced motion only for natural d20 results', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 480 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  const flash = page.locator('.dice-flash');
  const title = flash.locator('.dice-critical-title');

  await page.evaluate(() => { Math.random = () => 0.999; });
  await runCommand(page, '>t:d20+4');
  await expect(title).toBeInViewport({ ratio: 1 });
  await expect(title).toHaveText('Coup critique');
  await expect(title).toHaveCSS('animation-name', 'none');
  await expect(flash.locator('.dice-flash-total')).toHaveText('24');

  await page.evaluate(() => { Math.random = () => 0.94; });
  await runCommand(page, '>t:d20+1');
  await expect(flash.locator('.dice-flash-total')).toHaveText('20');
  await expect(title).toHaveCount(0);
});

test('throws a die from the tray without obscuring its controls', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => { Math.random = () => 0.5; });
  await clickSheetTool(page, 'Lancer de dés');
  const tray = page.getByRole('dialog', { name: 'Lancer de dés' });
  await tray.getByRole('button', { name: 'Lancer un d8' }).click();
  const flash = page.locator('.dice-flash');
  await expect(flash.locator('.dice-flight[data-sides="8"] canvas')).toBeVisible();
  await expect(flash).toHaveCSS('pointer-events', 'none');
  await expect(tray.getByRole('status')).toHaveText('1d8 : 5');
  const backdrop = page.locator('.dice-backdrop');
  await expect(backdrop).toHaveCSS('background-color', 'rgba(10, 12, 16, 0.66)');
  await expect(backdrop).toHaveCSS('pointer-events', 'none');
  await tray.getByRole('button', { name: 'Relancer', exact: true }).click();
  await expect(tray.locator('.dice-log-count')).toHaveText('2');

  await tray.getByRole('button', { name: 'Fermer le lanceur de dés' }).click();
  await clickToolbarAction(page, 'Résumé');
  await expect(page.locator('main')).toHaveAttribute('data-view', 'combat-summary');
  await clickSheetTool(page, 'Lancer de dés');
  await tray.getByRole('button', { name: 'Lancer un d6' }).click();
  await expect(flash.locator('.dice-flight[data-sides="6"] canvas')).toBeVisible();
});

test('reveals the tray result on landing or when the throw is dismissed', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => { Math.random = () => 0.5; });
  await clickSheetTool(page, 'Lancer de dés');
  const tray = page.getByRole('dialog', { name: 'Lancer de dés' });
  const launch = tray.getByRole('button', { name: 'Lancer un d8' });
  const latest = tray.locator('.dice-last');
  const count = tray.locator('.dice-log-count');
  const flash = page.locator('.dice-flash');

  await launch.click();
  await expect(tray.getByText('Jet en cours…', { exact: true })).toBeVisible();
  await expect(latest).toHaveCount(0);
  await expect(count).toHaveText('0');
  await expect(flash).toHaveAttribute('data-settled', 'true');
  await expect(latest.locator('.roll-total')).toHaveText('5');
  await expect(flash.locator('.dice-flash-total')).toHaveText('5');
  await page.waitForTimeout(850);
  await expect(flash).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(flash).toHaveCount(0);
  await expect(count).toHaveText('1');

  await launch.click();
  await expect(latest).toHaveCount(0);
  await expect(flash).toHaveAttribute('data-settled', 'false');
  await tray.getByRole('heading', { name: 'Dernier jet' }).click();
  await expect(flash).toHaveCount(0);
  await expect(latest.locator('.roll-total')).toHaveText('5');
  await expect(count).toHaveText('2');

  await launch.click();
  await expect(flash).toHaveAttribute('data-settled', 'false');
  await page.keyboard.press('Enter');
  await expect(flash).toHaveCount(0);
  await expect(latest.locator('.roll-total')).toHaveText('5');
  await expect(count).toHaveText('3');
});

test('can turn off click dismissal for dice animations and restore it', async ({ page }) => {
  await openApp(page);
  const settings = page.getByRole('dialog', { name: 'Paramètres de la fiche' });
  const option = settings.getByRole('checkbox', { name: 'Fermer l’animation en cliquant' });
  const openSettings = () => clickToolbarAction(page, 'Paramètres');
  const closeSettings = () => settings.getByRole('button', { name: 'Terminé' }).click();
  const tray = page.getByRole('dialog', { name: 'Lancer de dés' });
  const openTray = () => clickSheetTool(page, 'Lancer de dés');
  const launch = tray.getByRole('button', { name: 'Lancer un d8' });
  const clickPage = () => tray.getByRole('heading', { name: 'Dernier jet' }).click();
  const flash = page.locator('.dice-flash');

  await openSettings();
  await expect(option).toBeChecked();
  await option.uncheck();
  await closeSettings();
  await page.reload();
  await openSettings();
  await expect(option).not.toBeChecked();
  await closeSettings();

  await openTray();
  await launch.click();
  await clickPage();
  await expect(flash).toHaveAttribute('data-settled', 'true');
  await clickPage();
  await expect(flash).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(flash).toHaveCount(0);

  await tray.getByRole('button', { name: 'Fermer le lanceur de dés' }).click();
  await openSettings();
  await option.check();
  await closeSettings();
  await openTray();
  await launch.click();
  await clickPage();
  await expect(flash).toHaveCount(0);
  await expect(tray.locator('.dice-log-count')).toHaveText('2');
});

test('opens the dice settings from the tray and returns focus to the gear', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 600 });
  await openApp(page);
  await clickSheetTool(page, 'Lancer de dés');
  const tray = page.getByRole('dialog', { name: 'Lancer de dés', exact: true });
  const gear = tray.getByRole('button', { name: 'Paramètres des dés', exact: true });
  const settings = page.getByRole('dialog', { name: 'Paramètres de la fiche' });
  const heading = settings.getByRole('heading', { name: 'Lancer de dés', exact: true });
  await gear.click();
  await expect(heading).toBeFocused();
  await expect(settings.getByRole('slider', { name: 'Puissance du lancer' })).toBeInViewport();
  const headerBottom = await settings.locator('.app-modal-heading').evaluate((header) => header.getBoundingClientRect().bottom);
  expect((await heading.boundingBox()).y).toBeGreaterThanOrEqual(headerBottom);
  await page.keyboard.press('Escape');
  await expect(settings).toBeHidden();
  await expect(gear).toBeFocused();

  await gear.click();
  await settings.getByRole('button', { name: 'Terminé', exact: true }).scrollIntoViewIfNeeded();
  await settings.getByRole('button', { name: 'Fermer les paramètres', exact: true }).click();
  await expect(settings).toBeHidden();
  await expect(gear).toBeFocused();
});

test('throws grouped dice in one gesture and saves the setting', async ({ page, isMobile }) => {
  await openApp(page);
  const manual = page.getByRole('checkbox', { name: 'Lancer les dés à la main' });
  const settings = page.getByRole('dialog', { name: 'Paramètres de la fiche' });
  const openSettings = () => clickToolbarAction(page, 'Paramètres');
  const closeSettings = () => settings.getByRole('button', { name: 'Terminé' }).click();
  await openSettings();
  await expect(manual).not.toBeChecked();
  await manual.check();
  await closeSettings();
  await page.reload();
  await openSettings();
  await expect(manual).toBeChecked();
  await closeSettings();

  await page.evaluate(() => { Math.random = () => 0.5; });
  await clickSheetTool(page, 'Lancer de dés');
  const tray = page.getByRole('dialog', { name: 'Lancer de dés', exact: true });
  await tray.getByRole('textbox', { name: 'Jet personnalisé' }).fill('2d6+d8+3');
  await tray.getByRole('button', { name: 'Lancer', exact: true }).click();
  const table = page.getByRole('dialog', { name: 'Lancer les dés à la main' });
  const waiting = table.locator('.dice-manual-die');
  const total = table.locator('.dice-flash-total');
  const instructions = table.getByText('Saisissez un dé', { exact: false });
  const cancel = table.getByRole('button', { name: 'Annuler', exact: true });
  await expect(waiting).toHaveCount(3);
  await expect(instructions).toBeVisible();
  await expect(cancel).toBeVisible();
  await expect(waiting.first()).toHaveCSS('border-top-width', '0px');
  await expect(waiting.first()).toHaveCSS('box-shadow', 'none');
  if (!isMobile) {
    await expect(waiting.first()).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(waiting.nth(1)).toBeFocused();
    await expect(waiting.nth(1)).toHaveCSS("outline-style", "none");
  }
  await expect(total).toBeHidden();
  const die = table.getByRole('button', { name: 'Lancer un d8', exact: true });
  const box = await die.boundingBox();
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const expectHeldDiceToRotate = async () => {
    const controls = await waiting.all();
    const centers = await Promise.all(controls.map(async (control) => {
      await expect(control).toHaveCSS('color', 'rgba(0, 0, 0, 0)');
      const bounds = await control.boundingBox();
      return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
    }));
    const facePixels = () => table.locator('canvas').evaluate((canvas, points) => {
      const rect = canvas.getBoundingClientRect();
      const scale = canvas.width / rect.width;
      const context = canvas.getContext('2d');
      return points.map((center) => {
        const x = Math.round((center.x - rect.left) * scale);
        const y = Math.round((center.y - rect.top) * scale);
        return [...context.getImageData(x - 8, y - 8, 16, 16).data].join(',');
      });
    }, centers);
    const firstFaces = await facePixels();
    await expect.poll(async () => {
      const nextFaces = await facePixels();
      return nextFaces.filter((pixels, index) => pixels !== firstFaces[index]).length;
    }).toBe(centers.length);
  };
  const companionBefore = await waiting.first().boundingBox();
  const expectCompanionMoved = async () => {
    const current = await waiting.first().boundingBox();
    expect(Math.hypot(current.x - companionBefore.x, current.y - companionBefore.y)).toBeGreaterThan(10);
  };
  if (isMobile) {
    const touch = await page.context().newCDPSession(page);
    const send = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints });
    await send('touchStart', [point]);
    await expect(instructions).toBeHidden();
    await expect(cancel).toBeHidden();
    await expectHeldDiceToRotate();
    await send('touchMove', [{ x: point.x - 65, y: point.y + 55 }]);
    await expect(die).toHaveAttribute('data-grabbed', 'true');
    await expectCompanionMoved();
    await send('touchEnd', []);
    await touch.detach();
  } else {
    await die.click();
    await expect(waiting).toHaveCount(3);
    await expect(instructions).toBeHidden();
    await expect(cancel).toBeHidden();
    await page.mouse.move(point.x, point.y);
    await page.mouse.down();
    await expectHeldDiceToRotate();
    await page.mouse.move(point.x + 30, point.y - 25, { steps: 3 });
    await page.mouse.move(point.x - 65, point.y + 55, { steps: 5 });
    await expect(die).toHaveAttribute('data-grabbed', 'true');
    await expectCompanionMoved();
    await page.mouse.move(point.x - 61, point.y + 53, { steps: 2 });
    await page.mouse.up();
  }
  await expect(waiting).toHaveCount(0);
  await expect(table.locator('.dice-flash')).toHaveAttribute('data-settled', 'false');
  await expect(total).toBeHidden();
  await expect(total).toBeVisible();
  await expect(total).toHaveText('16');
  await page.keyboard.press('Enter');
  await expect(table).toHaveCount(0);
  await expect(tray.locator('.dice-log-count')).toHaveText('1');

  await tray.getByRole('button', { name: 'Relancer' }).click();
  await expect(waiting).toHaveCount(3);
  await waiting.first().press('Space');
  await expect(waiting).toHaveCount(0);
  await expect(total).toBeVisible();
  await expect(total).toHaveText('16');
  await page.keyboard.press('Enter');
  await expect(table).toHaveCount(0);
  await tray.getByRole('button', { name: 'Relancer' }).click();
  await expect(waiting).toHaveCount(3);
  await expect(cancel).toBeVisible();
  if (isMobile) await waiting.first().tap();
  else await waiting.first().click();
  await expect(cancel).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(table).toHaveCount(0);
  await expect(tray.locator('.dice-log-count')).toHaveText('2');
  await expect(page.locator('.dice-flash')).toHaveCount(0);
});

test('keeps the held die still when spin speed is set to zero', async ({ page }) => {
  await openApp(page);
  await clickToolbarAction(page, 'Paramètres');
  await page.getByRole('checkbox', { name: 'Lancer les dés à la main' }).check();
  const spin = page.getByRole('slider', { name: 'Vitesse de rotation' });
  await spin.press('Home');
  await expect(spin).toHaveAttribute('aria-valuetext', '0%');
  await page.getByRole('button', { name: 'Terminé' }).click();
  await runCommand(page, '>t:d6');

  const table = page.getByRole('dialog', { name: 'Lancer les dés à la main' });
  const die = table.getByRole('button', { name: 'Lancer un d6', exact: true });
  await die.hover();
  await page.mouse.down();
  await expect(die).toHaveAttribute('data-grabbed', 'true');
  const stableFace = await table.locator('canvas').evaluate(async (canvas) => {
    const context = canvas.getContext('2d');
    const x = Math.floor(canvas.width / 2) - 8;
    const y = Math.floor(canvas.height / 2) - 8;
    const facePixels = () => [...context.getImageData(x, y, 16, 16).data].join(',');
    const first = facePixels();
    await new Promise((resolve) => setTimeout(resolve, 250));
    return facePixels() === first;
  });
  expect(stableFace).toBe(true);
  await page.mouse.up();
});

test('keeps manual percentile dice interactive with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await clickToolbarAction(page, 'Paramètres');
  await page.getByRole('checkbox', { name: 'Lancer les dés à la main' }).check();
  await page.getByRole('button', { name: 'Terminé' }).click();
  await page.evaluate(() => { Math.random = () => 0.5; });
  await runCommand(page, '>t:d100');
  const table = page.getByRole('dialog', { name: 'Lancer les dés à la main' });
  const ones = table.getByRole('button', { name: 'Lancer les unités du d100' });
  await table.getByRole('button', { name: 'Lancer les dizaines du d100' }).press('Enter');
  await expect(ones).toHaveCount(0);
  await expect(table.locator('.dice-flash-total')).toBeVisible();
  await expect(table.locator('.dice-flash-total')).toHaveText('51');
});

test('saves the dice sliders and covers the visible viewport when it resizes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  const settings = page.getByRole('dialog', { name: 'Paramètres de la fiche' });
  const power = settings.getByRole('slider', { name: 'Puissance du lancer' });
  const spin = settings.getByRole('slider', { name: 'Vitesse de rotation' });
  await clickToolbarAction(page, 'Paramètres');
  await expect(power).toHaveAttribute('aria-valuetext', '100%');
  await expect(spin).toHaveAttribute('aria-valuetext', '100%');
  await power.fill('50');
  await expect(power).toHaveAttribute('aria-valuetext', '50%');
  await power.fill('125');
  await expect(power).toHaveAttribute('aria-valuetext', '200%');
  await power.press('End');
  await expect(power).toHaveAttribute('aria-valuetext', '300%');
  await spin.press('Home');
  await settings.getByRole('button', { name: 'Terminé' }).click();
  await page.reload();
  await clickToolbarAction(page, 'Paramètres');
  await expect(power).toHaveAttribute('aria-valuetext', '300%');
  await expect(spin).toHaveAttribute('aria-valuetext', '0%');
  await settings.getByRole('button', { name: 'Terminé' }).click();

  await runCommand(page, '>t:d20');
  const veil = page.locator('.dice-backdrop');
  await expect(veil).toBeVisible();
  const { width, height } = page.viewportSize();
  await page.setViewportSize({ width, height: height + 85 });
  await expect.poll(() => veil.evaluate((element) => {
    const { offsetLeft, offsetTop, width: viewportWidth, height: viewportHeight } = window.visualViewport;
    const bounds = element.getBoundingClientRect();
    const canvas = element.parentElement.querySelector('canvas')?.getBoundingClientRect();
    if (!canvas) return Infinity;
    return Math.max(...[
      bounds.x - offsetLeft, bounds.y - offsetTop, bounds.width - viewportWidth, bounds.height - viewportHeight,
      canvas.x - bounds.x, canvas.y - bounds.y, canvas.width - bounds.width, canvas.height - bounds.height,
    ].map(Math.abs));
  })).toBeLessThan(1);
});

test('saves the dice size and scales the dice within the viewport', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 600 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  const settings = page.getByRole('dialog', { name: 'Paramètres de la fiche' });
  const size = settings.getByRole('slider', { name: 'Taille des dés' });
  const openSettings = () => clickToolbarAction(page, 'Paramètres');
  const closeSettings = () => settings.getByRole('button', { name: 'Terminé' }).click();
  const canvas = page.locator('.dice-flash[data-settled="true"] canvas');
  const rollBounds = async (formula, count) => {
    await runCommand(page, `>t:${formula}`);
    await expect(canvas).toHaveAttribute('data-dice-count', String(count));
    const bounds = await canvas.evaluate((surface) => {
      const { width, height } = surface;
      const { data } = surface.getContext('2d').getImageData(0, 0, width, height);
      let left = width;
      let right = -1;
      for (let alpha = 3; alpha < data.length; alpha += 4) {
        if (data[alpha] !== 255) continue;
        const x = ((alpha - 3) / 4) % width;
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
      return { span: right - left + 1, left, rightMargin: width - right - 1 };
    });
    await page.keyboard.press('Enter');
    await expect(canvas).toHaveCount(0);
    return bounds;
  };

  await page.evaluate(() => { Math.random = () => 0.47; });
  await openSettings();
  await expect(size).toHaveAttribute('aria-valuetext', '100%');
  await size.press('Home');
  await expect(size).toHaveAttribute('aria-valuetext', '50%');
  await closeSettings();
  const small = await rollBounds('d20', 1);

  await openSettings();
  await size.press('End');
  await closeSettings();
  await page.reload();
  await openSettings();
  await expect(size).toHaveAttribute('aria-valuetext', '200%');
  await closeSettings();
  await page.evaluate(() => { Math.random = () => 0.47; });
  const large = await rollBounds('d20', 1);
  expect(small.span).toBeGreaterThan(0);
  expect(large.span / small.span).toBeGreaterThan(3.5);

  const crowded = await rollBounds('20d6', 20);
  expect(crowded.span).toBeGreaterThan(large.span);
  expect(crowded.left).toBeGreaterThan(0);
  expect(crowded.rightMargin).toBeGreaterThan(0);
});

test('shades 3D dice with dark theme colors and gold numerals', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  const canvas = page.locator('.dice-flash[data-settled="true"] canvas');
  await page.evaluate(() => { Math.random = () => 0.47; });

  const materialColors = () => canvas.evaluate((surface) => {
    const pixels = surface.getContext('2d').getImageData(0, 0, surface.width, surface.height).data;
    let red = 0;
    let blue = 0;
    let gold = 0;
    let dark = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index + 3] !== 255) continue;
      const r = pixels[index];
      const g = pixels[index + 1];
      const b = pixels[index + 2];
      if (r > 195 && g > 135 && g - b > 30 && r - b > 60) gold += 1;
      if (Math.max(r, g, b) < 80) dark += 1;
      if (r < 195 && r - b > 30) red += 1;
      if (b - r > 30) blue += 1;
    }
    return { balance: blue - red, gold, dark };
  });

  for (const [theme, balance] of [['fighter', -1], ['wizard', 1]]) {
    await clickToolbarAction(page, 'Paramètres');
    const settings = page.getByRole('dialog', { name: 'Paramètres de la fiche' });
    await settings.getByLabel('Apparence de la fiche').selectOption(theme);
    await settings.getByRole('button', { name: 'Terminé' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-theme', theme);
    await runCommand(page, '>t:d20');
    await expect.poll(async () => (await materialColors()).balance * balance).toBeGreaterThan(100);
    const { gold, dark } = await materialColors();
    expect(gold).toBeGreaterThan(30);
    expect(dark).toBeGreaterThan(500);
  }
});

test('renders a percentile pair alongside a regular d10', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await page.evaluate(() => { Math.random = () => 0.999; });
  await runCommand(page, '>t:d10+d100');
  const flash = page.locator('.dice-flash');
  await expect(flash.locator('canvas[data-dice-count="3"]')).toBeVisible();
  await expect(flash.locator('.dice-flash-total')).toHaveText('110');
  await expect(flash.getByRole('status')).toHaveText('d10+d100 : 110');
});

test('groups the dice formula and total in a bottom-centered card', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 600 });
  await openApp(page);
  const flash = page.locator('.dice-flash');
  const card = flash.locator('.dice-flash-result');
  const label = card.locator('.dice-flash-label');
  const total = card.locator('.dice-flash-total');
  const expectResultCard = async (formula) => {
    await expect(card).toBeVisible();
    await expect(card).toHaveCSS('bottom', '72px');
    await expect(card).toHaveCSS('border-top-width', '1px');
    await expect(label).toHaveText(formula);
    const bounds = await card.evaluate((element) => {
      const formulaText = element.querySelector('.dice-flash-label');
      const resultText = element.querySelector('.dice-flash-total');
      const { left, right } = element.getBoundingClientRect();
      return {
        center: ((left + right) - window.innerWidth) / 2,
        inset: Math.min(left, window.innerWidth - right),
        formulaAboveTotal: formulaText.getBoundingClientRect().bottom <= resultText.getBoundingClientRect().top,
        formulaFits: formulaText.scrollWidth <= formulaText.clientWidth,
        formulaSize: parseFloat(getComputedStyle(formulaText).fontSize),
        totalSize: parseFloat(getComputedStyle(resultText).fontSize),
      };
    });
    expect(Math.abs(bounds.center)).toBeLessThan(1);
    expect(bounds.inset).toBeGreaterThanOrEqual(11);
    expect(bounds.formulaAboveTotal).toBe(true);
    expect(bounds.formulaFits).toBe(true);
    expect(bounds.totalSize).toBeGreaterThan(bounds.formulaSize * 2);
  };

  await runCommand(page, '>t:2d6+5');
  await expect(flash).toHaveAttribute('data-settled', 'false');
  await expect(card).toBeHidden();
  await expectResultCard('2d6 + 5');
  await page.keyboard.press('Enter');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await runCommand(page, '>t:d6-1');
  await expectResultCard('d6 − 1');
  await runCommand(page, '>t:d6');
  await expectResultCard('d6');
  await expect(total).toHaveText(/^[1-6]$/);
  await runCommand(page, '>t:d4+d6+d8+d10+d12+d20+d100');
  await expectResultCard('d4 + d6 + d8 + d10 + d12 + d20 + d100');
});

test('chooses advantage and disadvantage from a check die context menu', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await clickSheetTool(page, 'Lancer de dés');
  const diceDialog = page.getByRole('dialog', { name: 'Lancer de dés' });
  await expect(diceDialog.locator('.dice-modes')).toHaveCount(0);
  await page.keyboard.press('Escape');

  const forceCheck = page.getByRole('button', { name: /Force.*Sauvegarde/ });
  const modeMenu = page.getByRole('menu', { name: /Choisir le mode pour/ });
  const flash = page.locator('.dice-flash');
  await page.evaluate(() => { Math.random = () => 0.5; });
  await forceCheck.click();
  if (testInfo.project.name === 'chromium-mobile') {
    await modeMenu.getByRole('menuitem', { name: 'Normal', exact: true }).click();
  }
  await expect(flash.getByRole('status')).toContainText(': 17');
  await expect(flash).toHaveCount(0);

  await page.evaluate(() => {
    window.__diceRandomValues = [0, 0.999];
    window.__diceRandomIndex = 0;
    Math.random = () => window.__diceRandomValues[window.__diceRandomIndex++];
  });
  await forceCheck.click({ button: 'right' });
  await expect(modeMenu.getByRole('menuitem')).toHaveCount(3);
  await modeMenu.getByRole('menuitem', { name: 'Avantage', exact: true }).click();
  await expect(flash.locator('canvas[data-dice-count="2"]')).toBeVisible();
  await expect(flash.getByRole('status')).toContainText(': 26');
  await expect(flash.locator('canvas')).not.toHaveAttribute('data-critical-effect');
  expect(await colouredDice(flash.locator('canvas'))).toEqual([false, true]);
  await expect(flash).toHaveCount(0);

  await page.evaluate(() => {
    window.__diceRandomValues = [0, 0.999];
    window.__diceRandomIndex = 0;
  });
  await forceCheck.click({ button: 'right' });
  await modeMenu.getByRole('menuitem', { name: 'Désavantage', exact: true }).click();
  await expect(flash.getByRole('status')).toContainText(': 7');
  expect(await colouredDice(flash.locator('canvas'))).toEqual([true, false]);

  await page.evaluate(() => { Math.random = () => 0.5; });
  await forceCheck.click({ button: 'right' });
  await modeMenu.getByRole('menuitem', { name: 'Avantage', exact: true }).click();
  await expect(flash.getByRole('status')).toContainText(': 17');
  expect(await colouredDice(flash.locator('canvas'))).toEqual([true, false]);
});

test('offers every roll mode by touch on phone and tablet', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-mobile', 'Requires a touch screen');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  const forceCheck = page.getByRole('button', { name: /Force.*Sauvegarde/ });
  const modeMenu = page.getByRole('menu', { name: /Choisir le mode pour/ });
  const flash = page.locator('.dice-flash');

  for (const width of [393, 800]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [mode, total] of [['Normal', 7], ['Avantage', 26], ['Désavantage', 7]]) {
      await page.evaluate(() => {
        window.__diceRandomValues = [0, 0.999];
        window.__diceRandomIndex = 0;
        Math.random = () => window.__diceRandomValues[window.__diceRandomIndex++];
      });
      await forceCheck.tap();
      await expect(modeMenu).toBeVisible();
      await modeMenu.getByRole('menuitem', { name: mode, exact: true }).tap();
      await expect(flash.getByRole('status')).toContainText(`: ${total}`);
      await expect(flash).toHaveCount(0);
    }
  }
});

test('uses keyboard shortcuts and keeps mobile content within the viewport', async ({ page }, testInfo) => {
  await openApp(page);

  if (testInfo.project.name === 'chromium-desktop') {
    await page.keyboard.press('d');
    await expect(page.getByRole('dialog', { name: 'Lancer de dés' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Lancer de dés' })).toHaveCount(0);
    await page.keyboard.press('?');
    await expect(page.getByRole('dialog', { name: 'Raccourcis clavier' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Raccourcis clavier' })).toHaveCount(0);
  }

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);

  await page.setViewportSize({ width: 320, height: 640 });
  await clickSheetTool(page, 'Lancer de dés');
  const tray = page.getByRole('dialog', { name: 'Lancer de dés' });
  await tray.getByRole('button', { name: 'Fermer le lanceur de dés' }).click();
  await expect(tray).toHaveCount(0);
});

test('opens quick reference from the tools dock', async ({ page }) => {
  await openApp(page);
  await clickSheetTool(page, /Carac\. & comp\./);
  await expect(page.getByRole('dialog', { name: /Caractéristiques & Compétences/ })).toContainText('+3');
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');
});

test('jumps to sections and unfolds them while keeping the character route', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await expect(page).toHaveURL(/#\/characters\/[^/]+$/);
  const characterUrl = page.url();
  const navigation = page.getByRole('navigation', { name: 'Navigation dans la fiche' });
  const sections = navigation.getByRole('button', { name: 'Sections', exact: true });
  const identity = navigation.getByRole('button', { name: 'Identité', exact: true });
  await page.keyboard.press('n');
  if (await sections.isVisible()) {
    await expect(sections).toBeFocused();
    await sections.press('Enter');
  }
  await expect(identity).toHaveAttribute('aria-current', 'location');
  await expect(identity).toBeFocused();
  if (await sections.isVisible()) await page.keyboard.press('Escape');

  const weapons = page.locator('#section-armes');
  const weaponsTitle = weapons.getByRole('button', { name: 'Armes', exact: true });
  await weaponsTitle.click();
  await expect(weaponsTitle).toHaveAttribute('aria-expanded', 'false');

  for (const [label, id] of [['Maîtrises', 'maitrises'], ['Armes', 'armes'], ['Identité', 'header']]) {
    const shortcut = navigation.getByRole('button', { name: label, exact: true });
    if (!(await shortcut.isVisible())) {
      await sections.click();
    }
    await shortcut.click();
    await expect(navigation).toBeInViewport();
    await expect(page).toHaveURL(characterUrl);
    const section = page.locator(`#section-${id}`);
    await expect(section).toBeInViewport();
    await expect(section).toBeFocused();
    await expect(navigation.locator(`#sheet-section-list button[aria-controls="section-${id}"]`))
      .toHaveAttribute('aria-current', 'location');
  }
  await expect(weaponsTitle).toHaveAttribute('aria-expanded', 'true');

  await page.locator('#section-combat').evaluate((panel) => panel.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(navigation.locator('#sheet-section-list button[aria-controls="section-combat"]')).toHaveAttribute('data-visible', 'true');
});

test('uses a full sidebar, an icon rail and a mobile bottom bar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await openApp(page);
  const navigation = page.getByRole('navigation', { name: 'Navigation dans la fiche' });
  const rail = page.locator('.sheet-rail');
  const tools = page.locator('#sheet-tools');
  const identityLabel = navigation.locator('#sheet-section-list').getByText('Identité', { exact: true });
  const toggle = navigation.getByRole('button', { name: 'Afficher les libellés des sections' });
  await expect(rail).toHaveCSS('position', 'sticky');
  await expect(identityLabel).toBeVisible();
  const sidebarBounds = await navigation.boundingBox();
  const dockBounds = await tools.boundingBox();
  expect(dockBounds.x).toBe(sidebarBounds.x);
  expect(dockBounds.width).toBe(sidebarBounds.width);
  expect(dockBounds.y).toBeGreaterThan(sidebarBounds.y + sidebarBounds.height);
  const sectionRow = await navigation.locator('#sheet-section-list button').first().boundingBox();
  const toolRows = await tools.getByRole('button').evaluateAll((buttons) => buttons.map((button) => {
    const { x, y, width, height } = button.getBoundingClientRect();
    return { x, y, width, height };
  }));
  expect(toolRows).toHaveLength(5);
  toolRows.forEach(({ x, width, height }) => {
    expect(x).toBe(sectionRow.x);
    expect(width).toBe(sectionRow.width);
    expect(height).toBe(sectionRow.height);
  });
  expect(toolRows.map(({ y }) => y)).toEqual([...toolRows].sort((a, b) => a.y - b.y).map(({ y }) => y));
  expect(new Set(toolRows.map(({ y }) => y)).size).toBe(5);
  const diceButton = tools.getByRole('button', { name: 'Lancer de dés' });
  const search = tools.getByRole('button', { name: 'Rechercher et commandes rapides' });
  const shortcut = tools.getByRole('button', { name: 'Afficher les raccourcis clavier' });
  const searchBounds = await search.boundingBox();
  const shortcutBounds = await shortcut.boundingBox();
  expect(searchBounds.y).toBeGreaterThan(toolRows[2].y + toolRows[2].height);
  expect(shortcutBounds.y).toBeGreaterThan(searchBounds.y + searchBounds.height);
  expect((await rail.boundingBox()).y + (await rail.boundingBox()).height - shortcutBounds.y - shortcutBounds.height).toBeLessThan(10);
  expect(await diceButton.evaluate((button) => getComputedStyle(button).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  const searchLabel = search.locator('span');
  await expect(searchLabel).toHaveCSS('position', 'static');
  expect(dockBounds.x + dockBounds.width).toBeLessThan((await page.locator('.sheet').boundingBox()).x);
  await toggle.click();
  await expect(identityLabel).toBeHidden();
  await expect(searchLabel).toHaveCSS('position', 'absolute');
  await toggle.click();

  await page.setViewportSize({ width: 990, height: 430 });
  await expect(identityLabel).toBeHidden();
  await expect(toggle).toBeHidden();
  await expect(rail).toHaveCSS('position', 'sticky');
  await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }));
  const compactBounds = await rail.boundingBox();
  expect(compactBounds.y).toBeGreaterThanOrEqual(0);
  expect(compactBounds.y + compactBounds.height).toBeLessThanOrEqual(430);
  await clickSheetTool(page, /Carac\. & comp\./);
  const reference = page.getByRole('dialog', { name: /Caractéristiques & Compétences/ });
  await expect(reference).toBeVisible();
  const popupBounds = await reference.boundingBox();
  expect(popupBounds.x).toBeGreaterThan(compactBounds.x + compactBounds.width);
  expect(popupBounds.y).toBeGreaterThanOrEqual(0);
  expect(popupBounds.y + popupBounds.height).toBeLessThanOrEqual(430);
  await page.keyboard.press('Escape');
  await expect(reference).toHaveCount(0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

  const sections = navigation.getByRole('button', { name: 'Sections', exact: true });
  const mobileToggle = tools.getByRole('button', { name: 'Afficher les outils' });
  const options = page.locator('#sheet-tool-options');
  for (const width of [393, 320]) {
    await page.setViewportSize({ width, height: 640 });
    await expect(rail).toHaveCSS('position', 'fixed');
    await expect(rail.getByRole('button')).toHaveCount(5);
    const bar = await rail.boundingBox();
    let previousRight = bar.x;
    for (const button of [sections, diceButton, mobileToggle, search, shortcut]) {
      await expect(button).toBeVisible();
      const bounds = await button.boundingBox();
      expect(bounds.x).toBeGreaterThanOrEqual(previousRight - 0.1);
      expect(bounds.width).toBeCloseTo((bar.width - 10) / 5, 0);
      expect(bounds.height).toBeGreaterThanOrEqual(44);
      expect(bounds.y).toBe(bar.y + (bar.height - bounds.height) / 2);
      previousRight = bounds.x + bounds.width;
    }
    expect(previousRight).toBeLessThanOrEqual(width);
    expect(bar.y + bar.height).toBeLessThanOrEqual(630);
    await expect(searchLabel).toHaveCSS('position', 'static');
    await expect(shortcut.getByText('Raccourcis', { exact: true })).toHaveCSS('position', 'static');
  }
  await expect(options).toBeHidden();
  const navBounds = await navigation.boundingBox();

  await diceButton.click();
  const tray = page.getByRole('dialog', { name: 'Lancer de dés' });
  await expect(tray).toBeVisible();
  await expect(options).toBeHidden();
  await tray.getByRole('button', { name: 'Fermer le lanceur de dés' }).click();
  await expect(tray).toHaveCount(0);

  await mobileToggle.focus();
  await mobileToggle.press('Enter');
  await expect(options.getByRole('button', { name: /Carac\. & comp\./ })).toBeFocused();
  await expect(options.getByText(/Carac\. & comp\./)).toHaveCSS('position', 'static');
  await expect(options.getByText('Apparence', { exact: true })).toHaveCSS('position', 'static');
  await expect(sections).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(options).toBeHidden();
  await expect(mobileToggle).toBeFocused();

  const sectionList = navigation.locator('#sheet-section-list');
  await expect(sectionList).toBeHidden();
  await sections.focus();
  await sections.press('Enter');
  await expect(sectionList).toBeVisible();
  const sectionsBounds = await sectionList.boundingBox();
  expect(sectionsBounds.y + sectionsBounds.height).toBeLessThan(navBounds.y);
  await expect(sectionList.getByRole('button', { name: 'Identité', exact: true })).toBeFocused();
  await expect(sectionList.getByRole('button', { name: 'Combat', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sectionList).toBeHidden();
  await expect(sections).toBeFocused();
  await sections.click();
  await page.evaluate(() => {
    window.addEventListener('scroll', () => {
      document.documentElement.dataset.firstScrollPosition = String(window.scrollY);
    }, { once: true });
  });
  await sectionList.getByRole('button', { name: 'Quêtes', exact: true }).click();
  await expect(sectionList).toBeHidden();
  const quests = page.locator('#section-quetes');
  await expect(quests).toBeFocused();
  await expect(quests.getByRole('heading').first()).toBeInViewport();
  await expect.poll(() => page.evaluate(() => {
    const { firstScrollPosition } = document.documentElement.dataset;
    return firstScrollPosition !== undefined && window.scrollY > Number(firstScrollPosition);
  })).toBe(true);

  await page.setViewportSize({ width: 667, height: 375 });
  await mobileToggle.click();
  await options.getByRole('button', { name: 'Apparence', exact: true }).click();
  const appearance = page.getByRole('dialog', { name: 'Apparence', exact: true });
  await appearance.getByRole('button', { name: 'Fermer l’apparence' }).click();
  await expect(appearance).toHaveCount(0);
});

test('opens the character appearance editor', async ({ page }) => {
  await openApp(page);
  await clickSheetTool(page, 'Apparence');
  const appearance = page.getByRole('dialog', { name: 'Apparence' });
  await expect(appearance).toBeVisible();
  await expect(appearance.getByRole('region', { name: 'Atelier d’avatar' })).toBeVisible();
  await appearance.getByRole('button', { name: 'Fermer l’apparence' }).click();
  await expect(appearance).toHaveCount(0);
});

test('rolls initiative with the sheet modifier from the quick reference', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await field(page, 'initiative').fill('+5');
  await clickSheetTool(page, /Carac\. & comp\./);
  const reference = page.getByRole('dialog', { name: /Caractéristiques & Compétences/ });
  await expect(reference.getByText('+5', { exact: true })).toBeVisible();

  await page.evaluate(() => { Math.random = () => 0.5; });
  await rollNormally(page, reference.getByRole('button', { name: 'Lancer Initiative ou choisir un mode' }));
  await expect(page.locator('.dice-flash').getByRole('status')).toHaveText('Initiative : 16');
  await expect(reference).toBeVisible();
});

test('keeps a tool tooltip above the open quick reference', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Hover requires a mouse');
  await openApp(page);
  const launcher = page.getByRole('button', { name: /Carac\. & comp\./ });
  await launcher.click();
  const reference = page.getByRole('dialog', { name: /Caractéristiques & Compétences/ });
  await expect(reference).toBeVisible();
  await launcher.hover();

  await expect.poll(() => launcher.evaluate((button) => getComputedStyle(button, '::after').opacity)).toBe('1');
  const launcherLayer = await launcher.evaluate((button) => Number(getComputedStyle(button).zIndex));
  const referenceLayer = await reference.evaluate((popup) => Number(getComputedStyle(popup).zIndex));
  expect(launcherLayer).toBeGreaterThan(referenceLayer);
});
