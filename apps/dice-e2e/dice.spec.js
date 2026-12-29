import { expect, test } from '@playwright/test';

async function showAppearance(page) {
  const toggle = page.getByTitle('Apparence');
  await toggle.waitFor({ state: 'attached' });
  if (await toggle.isVisible() && await toggle.getAttribute('aria-expanded') === 'false') await toggle.click();
}

test('builds a roll, drops the lower d20 and remembers the original request', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('Ajouter d6').click();
  await button('Augmenter').click();
  await button('Retirer d6').click();
  const formula = page.getByLabel('Formule');
  await expect(formula).toHaveValue('d20 + 1');
  await page.getByLabel('Type de jet').selectOption('avantage');
  await page.locator('.launch').click();
  await expect(page.locator('.status button.fallen-die')).toHaveCount(2);
  await expect(page.locator('.status [data-dropped]')).toHaveCount(1);
  const kept = await page.locator('.status .fallen-die:not([data-dropped])').innerText();
  await expect(page.locator('.status .dice-flash-total')).toHaveText(String(Number(kept) + 1));
  await page.reload();
  await button('Historique').click();
  await expect(page.locator('.log .roll-line .fallen-die')).toHaveCount(2);
  await expect(page.locator('.log .roll-line [data-dropped]')).toHaveCount(1);
  await page.getByRole('button', { name: /d20 \+ 1.*Avantage/ }).click();
  await expect(page.locator('.status button.fallen-die')).toHaveCount(2);
  await expect(formula).toHaveValue('d20 + 1');
  await formula.fill('2d6+{{dex}}');
  await expect(page.locator('.launch')).toBeDisabled();
  await expect(page.getByRole('alert')).toBeVisible();
  await formula.fill('4d6kh3-2');
  await formula.press('Enter');
  await expect(page.locator('.status button.fallen-die')).toHaveCount(4);
  await expect(page.locator('.status [data-dropped]')).toHaveCount(1);
  await button('Historique').click();
  await expect(page.locator('.log time')).toHaveCount(3);
  await button('Vider l’historique').click();
  await expect(page.locator('.log time')).toHaveCount(0);
});

test('switches sets and rolls in the square box, including an individual reroll', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.preview canvas')).toBeVisible();
  await showAppearance(page);
  await page.getByTitle('Collection de dés').click();
  await page.getByRole('button', { name: 'Givre' }).click();
  await page.getByLabel('Formule').fill('2d6');
  await page.locator('.launch').click();
  await expect(page.locator('.dice-again')).toHaveCount(2);
  await expect(page.locator('.status .result-card')).toBeVisible();
  const second = await page.locator('.status button.fallen-die').last().innerText();
  await page.locator('.dice-again').first().click();
  await expect(page.locator('.status .result-card')).toBeVisible();
  await expect(page.locator('.status button.fallen-die').last()).toHaveText(second);
  await expect(page.locator('.result-card .fallen-die[data-dropped]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Historique' }).click();
  await expect(page.locator('.log time')).toHaveCount(2);
  await page.reload();
  await expect(page.getByTitle('Collection de dés')).toContainText('Givre');
});

test('manual dice have no captions while waiting or held and still take a gesture', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Manuel' }).click();
  await page.getByLabel('Formule').fill('d20 + d4');
  await page.locator('.launch').click();
  await page.getByRole('button', { name: /annulez/ }).click();
  await expect(page.locator('.preview canvas')).toBeVisible();
  await page.locator('.launch').click();
  const die = page.getByRole('button', { name: 'Lancer le d20', exact: true });
  const other = page.getByRole('button', { name: 'Lancer le d4', exact: true });
  await expect(die).toBeVisible();
  await expect(die).toHaveText('');
  await expect(other).toHaveText('');
  await expect(page.locator('.status .result-card')).toHaveCount(0);
  const box = await die.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(die).toHaveAttribute('data-grabbed', 'true');
  await expect(die).toHaveText('');
  await expect(other).toHaveText('');
  await page.mouse.move(box.x + 70, box.y - 70, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator('.status .result-card')).toBeVisible();
  await expect(page.locator('.launch')).toBeInViewport();
});

test('supports English and stays usable without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function getContext(kind, ...args) {
      return kind.startsWith('webgl') ? null : original.call(this, kind, ...args);
    };
  });
  await page.goto('./');
  await page.getByTitle('Réglages').click();
  await page.getByLabel('Langue').selectOption('en');
  await page.getByRole('button', { name: 'Close' }).click();
  await page.reload();
  await expect(page.getByLabel('Formula')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.locator('.status .result-card')).toBeVisible();
  await expect(page.locator('.throw canvas')).toHaveCount(0);
  await expect(page.locator('.result-card button.fallen-die')).toHaveAccessibleName(/^Reroll d20/);
});

test('retires the old shape while keeping the velvet, size and previous roll', async ({ page }) => {
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('./');
  await page.evaluate(() => localStorage.setItem('chroniques-dice.settings', JSON.stringify({
    shape: 'hexagon', velvet: 'ruby', size: 95,
  })));
  await page.reload();
  const box = page.locator('.stage .box');
  await expect(box).toHaveAttribute('data-velvet', 'ruby');
  await expect(box.locator('.well')).toHaveCSS('clip-path', 'none');
  await expect(box.locator('canvas')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('chroniques-dice.settings')).shape)).toBeUndefined();
  await showAppearance(page);
  const slider = page.getByRole('slider', { name: 'Taille des dés' });
  await expect(slider).toHaveValue('95');
  await page.getByTitle('Rétablir la taille par défaut').click();
  await expect(slider).toHaveValue('100');
  await page.getByLabel('Formule').fill('d6 + d8');
  await page.locator('.launch').click();
  await expect(box.locator('.dice-again')).toHaveCount(2);
  await showAppearance(page);
  await page.getByTitle('Velours').click();
  const dialog = page.getByRole('dialog', { name: 'Velours' });
  await expect(dialog.getByRole('button', { name: /Hexagone|Rectangle/ })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Bordeaux' })).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: 'Saphir' }).click();
  await expect(dialog).toBeHidden();
  await expect(box).toHaveAttribute('data-velvet', 'navy');
  await expect(box.locator('.dice-again')).toHaveCount(2);
  await page.reload();
  await expect(box).toHaveAttribute('data-velvet', 'navy');
  await page.getByRole('button', { name: 'Historique' }).click();
  await expect(page.locator('.log time')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('previews only the selected dice, launches on click or Space and keeps the size', async ({ page }) => {
  await page.goto('./');
  const preview = page.locator('.preview canvas');
  const size = page.getByRole('slider', { name: 'Taille des dés' });
  const button = (name) => page.getByRole('button', { name, exact: true });
  await showAppearance(page);
  await expect(size).toHaveValue('100');
  await expect(preview).toHaveAttribute('data-dice-count', '1');
  await size.press('ArrowLeft');
  await expect(size).toHaveValue('95');
  await page.reload();
  await showAppearance(page);
  await expect(size).toHaveValue('95');
  await button('Ajouter d20').click();
  await button('Ajouter d20').click();
  await expect(preview).toHaveAttribute('data-dice-count', '3');
  await expect(page.locator('.preview .face')).toHaveText(['20', '20', '20']);
  await preview.click();
  await expect(page.locator('.status button.fallen-die')).toHaveCount(3);
  await button('Effacer').click();
  await expect(page.locator('.well canvas')).toHaveCount(0);
  await expect(page.locator('.preview')).toHaveCount(0);
  await expect(page.locator('.launch')).toBeDisabled();
  await button('Ajouter d6').click();
  await button('Ajouter d8').click();
  await expect(preview).toHaveAttribute('data-dice-count', '2');
  await expect(page.locator('.preview .face')).toHaveText(['6', '8']);
  await page.keyboard.press('Space');
  await expect(page.locator('.status button.fallen-die')).toHaveCount(2);
  await button('Historique').click();
  await expect(page.locator('.log time')).toHaveCount(2);
});

test('keeps the canvas intact when building 4d20 and fits the total without vertical scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const preview = page.locator('.preview canvas');
  await expect(preview).toHaveAttribute('data-dice-count', '1');
  // The renderer can detach and reattach the very same canvas between two frames.
  const monitor = await preview.evaluateHandle((canvas) => {
    const resets = [];
    const observer = new MutationObserver((records) => {
      records.forEach((record) => {
        if (record.target === canvas) resets.push(record.attributeName);
        if (Array.from(record.removedNodes).includes(canvas)) resets.push('detached');
      });
    });
    observer.observe(canvas.parentElement, { childList: true });
    observer.observe(canvas, { attributeFilter: ['width', 'height'] });
    return () => {
      observer.disconnect();
      return resets;
    };
  });
  const add = page.getByRole('button', { name: 'Ajouter d20', exact: true });
  await add.click();
  await add.click();
  await add.click();
  await expect(preview).toHaveAttribute('data-dice-count', '4');
  expect(await monitor.evaluate((read) => read())).toEqual([]);
  await preview.click();
  await expect(page.locator('.status button.fallen-die')).toHaveCount(4);
  await page.evaluate(() => document.fonts.ready);
  const total = page.locator('.status .dice-flash-total');
  await expect(page.locator('.result-card > header')).toHaveText('4d20');
  await expect(page.locator('.result-card .fallen-die[data-sides="20"]')).toHaveCount(4);
  await expect(total).toHaveCSS('overflow-y', 'visible');
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(page.locator('.launch')).toBeInViewport({ ratio: 1 });
  expect(await total.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
});

test('the preview follows advantage, keep rules and percentiles before any throw', async ({ page }) => {
  await page.goto('./');
  const preview = page.locator('.preview canvas');
  await page.getByLabel('Type de jet').selectOption('avantage');
  await expect(preview).toHaveAttribute('data-dice-count', '2');
  await page.getByLabel('Formule').fill('4d6kh3+2');
  await expect(preview).toHaveAttribute('data-dice-count', '4');
  await page.getByLabel('Formule').fill('d100');
  await expect(preview).toHaveAttribute('data-dice-count', '2');
  await page.getByLabel('Formule').fill('d0');
  await expect(page.locator('.preview')).toHaveCount(0);
  await page.getByRole('button', { name: 'Historique' }).click();
  await expect(page.locator('.log time')).toHaveCount(0);
});

test('lists a mixed roll in full and preserves history entries saved without a breakdown', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    localStorage.setItem('chroniques-dice.history', JSON.stringify([{
      time: 123, text: '2d6', mode: 'normal', total: 9,
    }]));
  });
  await page.goto('./');
  const expression = '4d20 + 3d12 + 3d10 + d8 + d6';
  await page.getByLabel('Formule').fill(expression);
  const tray = page.locator('.box');
  const before = await tray.boundingBox();
  await page.locator('.launch').click();
  const card = page.locator('.status .result-card');
  await expect(card.locator('header')).toHaveText(expression);
  expect(await tray.boundingBox()).toEqual(before);
  await expect(card.locator('button.fallen-die .shape')).toHaveCount(12);
  await expect(card.locator('[data-sides="12"]')).toHaveCount(3);
  const faces = await card.locator('.fallen-die b').allTextContents();
  await expect(card.locator('.dice-flash-total')).toHaveText(String(faces.reduce((sum, value) => sum + Number(value), 0)));
  await page.setViewportSize({ width: 320, height: 568 });
  expect(await card.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await card.locator('.fallen-die').last().click();
  await expect(card.locator('.fallen-die[data-dropped]')).toHaveText(faces[11]);
  await page.getByRole('button', { name: 'Historique' }).click();
  const rows = page.locator('.log .roll-line');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(1).locator('.fallen-die')).toHaveText(faces);
  await expect(rows.last().locator('strong')).toHaveText('9');
  await expect(rows.last().locator('.fallen-die')).toHaveCount(0);
});

test('keeps the portrait tray still through a throw, a long result and a reroll', async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 393, height: 659 } : { width: 768, height: 1024 });
  await page.goto('./');
  const tray = page.locator('.box');
  await expect(tray.locator('.preview canvas')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const before = await tray.boundingBox();
  // A resize during the animation can be invisible by the time the dice land.
  const monitor = await tray.evaluateHandle((node) => {
    const sizes = new Set();
    const observer = new ResizeObserver(([{ contentRect }]) => {
      sizes.add([contentRect.width, contentRect.height].join('x'));
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      return Array.from(sizes);
    };
  });
  await showAppearance(page);
  await page.getByLabel('Formule').fill('4d');
  await expect(page.getByRole('alert')).toBeInViewport();
  expect(await tray.boundingBox()).toEqual(before);
  await page.getByLabel('Formule').fill('4d20 + 3d12 + 3d10 + d8 + d6');
  await page.locator('.launch').click();
  const card = page.locator('.status .result-card');
  await expect(card.locator('button.fallen-die')).toHaveCount(12);
  expect(await tray.boundingBox()).toEqual(before);
  await expect(card).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.launch')).toBeInViewport({ ratio: 1 });
  await card.locator('button.fallen-die').last().click();
  await expect(card.locator('[data-dropped]')).toHaveCount(1);
  expect(await tray.boundingBox()).toEqual(before);
  await page.getByRole('button', { name: 'Effacer', exact: true }).click();
  await expect(card).toHaveCount(0);
  expect(await tray.boundingBox()).toEqual(before);
  expect(await monitor.evaluate((read) => read())).toHaveLength(1);
});

test('keeps a square tray across a resize, with the whole right side reserved in landscape', async ({ page, isMobile }) => {
  await page.goto('./');
  const box = page.locator('.stage .box');
  await expect(box.locator('canvas')).toBeVisible();
  const checkLayout = async (width, height) => {
    await page.setViewportSize({ width, height });
    const bounds = await box.boundingBox();
    expect(bounds.width).toBeCloseTo(bounds.height, 0);
    if (width > height) {
      expect(bounds).toEqual({
        x: width - height, y: 0, width: height, height,
      });
      const menu = await page.locator('.app-header, .tools, .controls').evaluateAll((items) => items.map((item) => item.getBoundingClientRect().right));
      expect(Math.max(...menu)).toBeLessThanOrEqual(bounds.x);
    }
    await expect(page.locator('.launch')).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  };
  if (isMobile) {
    await checkLayout(320, 568);
    await checkLayout(390, 844);
    await checkLayout(393, 659);
    await checkLayout(844, 390);
    await checkLayout(734, 343);
    await page.locator('.launch').click();
    await expect(page.locator('.status .result-card')).toBeInViewport({ ratio: 1 });
    await checkLayout(768, 1024);
    await checkLayout(1194, 834);
  } else {
    await checkLayout(1440, 900);
    await checkLayout(1024, 768);
    await page.locator('.launch').click();
    await expect(page.locator('.status .result-card')).toBeVisible();
    await checkLayout(1024, 768);
  }
});
