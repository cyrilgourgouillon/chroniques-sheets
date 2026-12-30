import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const formulaOf = (page) => page.getByLabel('Formule');
const card = (page) => page.locator('.result .result-card');
const mode = (page, name) => page.getByRole('radio', { name, exact: true });
const total = (page) => page.locator('.result .dice-flash-total');

/** Where a list is read: in the panel, or in a drawer when the panel has no room for it. */
async function openList(page, name, kind) {
  const opener = page.locator('.tabs').getByTitle(name);
  await opener.waitFor({ state: 'attached' });
  if (!await opener.isVisible()) return page.locator(`.lists .${kind}`);
  await opener.click();
  return page.locator(`.drawer .${kind}`);
}
const openHistory = (page) => openList(page, 'Derniers jets', 'history');
const openFavorites = (page) => openList(page, 'Favoris', 'favorites');
/** From the bar at the top, or from the one at the bottom. */
const openPanel = (page, name) => page.locator('nav').getByTitle(name).filter({ visible: true }).click();
async function closeDrawer(page) {
  if (await page.locator('.drawer').count()) await page.keyboard.press('Escape');
  await expect(page.locator('.drawer')).toHaveCount(0);
}

/** Dice that are known ahead of time. The result is drawn within the click. */
async function rigDice(page) {
  await page.addInitScript(() => {
    const draw = Math.random;
    window.natural = null;
    Math.random = () => (window.natural === null ? draw() : (window.natural - 0.5) / 20);
  });
  return (natural) => page.evaluate((value) => {
    window.natural = value;
    document.querySelector('.launch').click();
    window.natural = null;
  }, natural);
}

test('builds a roll, drops the lower d20 and remembers the original request', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await button(page, 'Ajouter d6').click();
  await button(page, 'Augmenter').click();
  await button(page, 'Retirer d6').click();
  await expect(formulaOf(page)).toHaveValue('d20 + 1');
  await mode(page, 'Avantage').click();
  await page.locator('.launch').click();
  await expect(page.locator('.result button.fallen-die')).toHaveCount(2);
  await expect(page.locator('.result [data-dropped]')).toHaveCount(1);
  const kept = await page.locator('.result .fallen-die:not([data-dropped])').innerText();
  await expect(total(page)).toHaveText(String(Number(kept) + 1));
  await expect(page.getByRole('status').filter({ hasText: `: ${Number(kept) + 1}` })).toBeAttached();

  await page.reload();
  await expect(formulaOf(page), 'the last formula is still there').toHaveValue('d20 + 1');
  await expect(mode(page, 'Avantage')).toBeChecked();
  let history = await openHistory(page);
  await expect(history.locator('.fallen-die')).toHaveCount(2);
  await expect(history.locator('[data-dropped]')).toHaveCount(1);
  await history.getByRole('button', { name: /d20 \+ 1.*Avantage/ }).click();
  await expect(page.locator('.drawer')).toHaveCount(0);
  await expect(page.locator('.result button.fallen-die')).toHaveCount(2);

  await formulaOf(page).fill('2d6+{{dex}}');
  await expect(page.locator('.launch')).toBeDisabled();
  await expect(page.getByRole('alert')).toBeVisible();
  await formulaOf(page).fill('4d6kh3-2');
  await formulaOf(page).press('Enter');
  await expect(page.locator('.result button.fallen-die')).toHaveCount(4);
  await expect(page.locator('.result [data-dropped]')).toHaveCount(1);

  history = await openHistory(page);
  await expect(history.locator('time')).toHaveCount(3);
  await history.getByRole('button', { name: 'Vider' }).click();
  await expect(history.locator('time')).toHaveCount(0);
  await history.getByRole('button', { name: 'Annuler' }).click();
  await expect(history.locator('time'), 'what was thrown away by mistake comes back').toHaveCount(3);
  await history.getByRole('button', { name: 'Vider' }).click();
  await page.reload();
  history = await openHistory(page);
  await expect(history).toContainText('Aucun jet');
});

test('a favourite is kept, named, rolled in one touch, then let go', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await formulaOf(page).fill('d20 + 7');
  const star = button(page, 'Garder dans les favoris');
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  const name = page.getByRole('textbox', { name: 'Nom de d20 + 7' });
  await expect(name).toBeFocused();
  await name.fill('Épée longue');
  await name.press('Enter');
  await closeDrawer(page);
  await button(page, 'Effacer').click();

  await page.reload();
  let favorites = await openFavorites(page);
  await favorites.getByRole('button', { name: /Épée longue/ }).click();
  await expect(card(page)).toContainText('d20 + 7');
  await expect(formulaOf(page)).toHaveValue('d20 + 7');
  // The same dice, typed in another way.
  await formulaOf(page).fill('1d20+7');
  await expect(star).toHaveAttribute('aria-pressed', 'true');

  favorites = await openFavorites(page);
  await favorites.getByRole('button', { name: 'Modifier' }).click();
  await favorites.getByRole('button', { name: 'Retirer Épée longue' }).click();
  await expect(favorites).toContainText('L’étoile');
  await closeDrawer(page);
  await expect(star).toHaveAttribute('aria-pressed', 'false');
});

test('a favourite that was let go comes back where it was, with its name', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('chroniques-dice.favorites')) {
      localStorage.setItem('chroniques-dice.favorites', JSON.stringify([
        { id: 1, label: 'Épée', text: 'd20 + 7', mode: 'normal' }, { id: 2, label: 'Boule de feu', text: '8d6', mode: 'normal' }, { id: 3, label: 'Dague', text: 'd20 + 5', mode: 'normal' },
      ]));
    }
  });
  await page.goto('./');
  let favorites = await openFavorites(page);
  await favorites.getByRole('button', { name: 'Modifier' }).click();
  const names = favorites.getByRole('textbox');
  const undo = favorites.getByRole('button', { name: 'Annuler' });
  await expect(undo).toHaveCount(0);
  await favorites.getByRole('button', { name: 'Retirer Boule de feu' }).click();
  await favorites.getByRole('button', { name: 'Retirer Épée' }).click();
  await expect(names).toHaveCount(1);
  await undo.click();
  await undo.click();
  await expect(undo).toHaveCount(0);
  expect(await names.evaluateAll((fields) => fields.map(({ value }) => value))).toEqual(['Épée', 'Boule de feu', 'Dague']);
  await favorites.getByRole('button', { name: 'Terminé' }).click();
  await closeDrawer(page);

  // The star lets go as well, and gives back the same.
  await formulaOf(page).fill('8d6');
  const star = button(page, 'Garder dans les favoris');
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  favorites = await openFavorites(page);
  await expect(favorites.locator('.chip b')).toHaveText(['Épée', 'Boule de feu', 'Dague']);
});

test('switches sets, and rolls one die again', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.preview canvas')).toBeVisible();
  await openPanel(page, 'Apparence');
  const drawer = page.getByRole('dialog', { name: 'Apparence' });
  await drawer.getByRole('button', { name: 'Givre' }).click();
  await expect(drawer, 'other choices may follow').toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-set', 'frost');
  await closeDrawer(page);
  await formulaOf(page).fill('2d6');
  await page.locator('.launch').click();
  await expect(page.locator('.dice-loose')).toHaveCount(2);
  await expect(card(page)).toBeVisible();
  const second = await page.locator('.result button.fallen-die').last().innerText();
  await page.locator('.dice-loose').first().click();
  await expect(card(page)).toBeVisible();
  await expect(page.locator('.result button.fallen-die').last()).toHaveText(second);
  await expect(page.locator('.result .fallen-die[data-dropped]')).toHaveCount(1);
  await expect((await openHistory(page)).locator('time')).toHaveCount(2);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-set', 'frost');
});

test('the colour is that of the d20, or of all the dice when the set has a single one', async ({ page }) => {
  await page.goto('./');
  await openPanel(page, 'Apparence');
  const drawer = page.getByRole('dialog', { name: 'Apparence' });
  await drawer.getByRole('group', { name: 'Couleur du d20' }).getByRole('button', { name: 'Émeraude' }).click();
  const dye = () => page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--dice-dye').trim());
  expect(await dye()).toBe('emerald');
  await drawer.getByRole('button', { name: 'Braise' }).click();
  const colors = drawer.getByRole('group', { name: 'Couleur des dés' });
  await expect(colors.getByRole('button', { name: 'Émeraude' })).toHaveAttribute('aria-pressed', 'true');
  await colors.getByRole('button', { name: 'D’origine' }).click();
  expect(await dye()).toBe('none');
  await colors.getByRole('button', { name: 'Saphir' }).click();
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-color', 'sapphire');
  expect(await dye()).toBe('sapphire');
});

/** Takes a die, carries it away and lets it go. */
async function fling(page, die, [x, y]) {
  const box = await die.boundingBox();
  const [left, top] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(left, top);
  await page.mouse.down();
  await page.mouse.move(left + x / 2, top + y / 2, { steps: 4 });
  await page.mouse.move(left + x, top + y, { steps: 4 });
  await page.mouse.up();
}

test('the dice can be taken and thrown at any time, from where they lie', async ({ page }) => {
  await page.goto('./');
  await formulaOf(page).fill('d20 + d4');
  const loose = page.locator('.dice-loose');
  await expect(loose).toHaveCount(2);
  await expect(loose.first()).toHaveAccessibleName('Lancer le d20');
  await expect(loose.first()).toHaveText('');
  await fling(page, loose.first(), [70, -60]);
  await expect(card(page)).toBeVisible();

  // Taken again: the result is no longer theirs, until they are put down.
  const die = await loose.first().boundingBox();
  const [left, top] = [die.x + die.width / 2, die.y + die.height / 2];
  await page.mouse.move(left, top);
  await page.mouse.down();
  await page.mouse.move(left + 30, top + 10, { steps: 4 });
  await expect(page.locator('.result')).toHaveAttribute('data-held', 'true');
  await expect(loose.first()).toHaveAttribute('data-grabbed', 'true');
  await page.mouse.move(left, top, { steps: 4 });
  await page.mouse.up();
  await expect(card(page)).toBeVisible();
  await expect((await openHistory(page)).locator('time').nth(1)).toBeAttached();
  await closeDrawer(page);

  const known = await (await openHistory(page)).locator('time').count();
  await closeDrawer(page);
  await fling(page, loose.first(), [-60, 40]);
  await expect(card(page)).toBeVisible();
  await expect(async () => expect(await (await openHistory(page)).locator('time').count()).toBe(known + 1)).toPass();
});

test('a theme is chosen among the classic ones, and stays', async ({ page }) => {
  await page.goto('./');
  await openPanel(page, 'Apparence');
  const drawer = page.getByRole('dialog', { name: 'Apparence' });
  await drawer.locator('.themes summary').click();
  const themes = drawer.getByRole('group', { name: 'Thème', exact: true }).getByRole('button');
  await expect(themes).toHaveCount(24);
  await themes.filter({ hasText: 'Druide' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'druid');
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'druid');
});

test('a natural 20 and a natural 1 are announced', async ({ page }) => {
  const roll = await rigDice(page);
  await page.goto('./');
  for (const [natural, title] of [[20, 'Coup critique'], [1, 'Échec critique']]) {
    await roll(natural);
    await expect(page.locator('.dice-critical-title span')).toHaveText(title);
    await expect(card(page)).toBeVisible();
  }
});

test('the keyboard stays where it was once the dice have landed', async ({ page, isMobile }) => {
  test.skip(isMobile, 'A finger has no focus to keep.');
  await page.goto('./');
  await expect(page.locator('.preview canvas')).toBeVisible();
  const add = button(page, 'Ajouter d20');
  await add.focus();
  await page.keyboard.press('Space');
  await expect(card(page)).toBeVisible();
  await expect(add).toBeFocused();
  await page.locator('.launch').focus();
  await page.keyboard.press('Enter');
  await expect(card(page)).toHaveCount(0);
  await expect(card(page)).toBeVisible();
  await expect(page.locator('.launch')).toBeFocused();
});

test('supports English and stays usable without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function getContext(kind, ...args) {
      return kind.startsWith('webgl') ? null : original.call(this, kind, ...args);
    };
  });
  await page.goto('./');
  await openPanel(page, 'Réglages');
  await page.getByRole('radio', { name: 'English' }).click();
  await page.getByRole('button', { name: 'Close' }).click();
  await page.reload();
  await expect(page.getByLabel('Formula')).toBeVisible();
  await page.locator('.standin').click();
  await expect(card(page)).toBeVisible();
  await expect(page.locator('.throw canvas')).toHaveCount(0);
  await expect(page.locator('.result button.fallen-die')).toHaveAccessibleName(/^Reroll d20/);
});

test('keeps what earlier versions stored: velvet, size and rolls without a breakdown', async ({ page }) => {
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.addInitScript(() => {
    if (localStorage.getItem('chroniques-dice.settings')) return;
    localStorage.setItem('chroniques-dice.settings', JSON.stringify({ shape: 'hexagon', velvet: 'ruby', size: 95 }));
    localStorage.setItem('chroniques-dice.history', JSON.stringify([{
      time: 123, text: '2d6', mode: 'normal', total: 9,
    }]));
  });
  await page.goto('./');
  await openPanel(page, 'Apparence');
  const drawer = page.getByRole('dialog', { name: 'Apparence' });
  const slider = page.getByRole('slider', { name: 'Taille des dés' });
  await expect(slider).toHaveValue('95');
  await page.getByTitle('Rétablir la taille par défaut').click();
  await expect(slider).toHaveValue('100');
  const velvets = drawer.getByRole('group', { name: 'Velours' });
  await expect(velvets.getByRole('button', { name: 'Bordeaux' })).toHaveAttribute('aria-pressed', 'true');
  await velvets.getByRole('button', { name: 'Saphir' }).click();
  await closeDrawer(page);
  await page.reload();
  await openPanel(page, 'Apparence');
  await expect(velvets.getByRole('button', { name: 'Saphir' })).toHaveAttribute('aria-pressed', 'true');
  await closeDrawer(page);
  const history = await openHistory(page);
  await expect(history.locator('strong')).toHaveText('9');
  await expect(history.locator('.fallen-die')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('previews only the selected dice, and launches on a touch or on Space', async ({ page }) => {
  await page.goto('./');
  const preview = page.locator('.preview canvas');
  await expect(preview).toHaveAttribute('data-dice-count', '1');
  await button(page, 'Ajouter d20').click();
  await button(page, 'Ajouter d20').click();
  await expect(preview).toHaveAttribute('data-dice-count', '3');
  await expect(page.locator('.preview .face')).toHaveText(['20', '20', '20']);
  await page.locator('.dice-loose').first().click();
  await expect(page.locator('.result button.fallen-die')).toHaveCount(3);
  await button(page, 'Effacer').click();
  await expect(page.locator('.felt canvas')).toHaveCount(0);
  await expect(page.locator('.preview')).toHaveCount(0);
  await expect(page.locator('.launch')).toBeDisabled();
  await button(page, 'Ajouter d6').click();
  await button(page, 'Ajouter d8').click();
  await expect(preview).toHaveAttribute('data-dice-count', '2');
  await expect(page.locator('.preview .face')).toHaveText(['6', '8']);
  await page.keyboard.press('Space');
  await expect(page.locator('.result button.fallen-die')).toHaveCount(2);
  await expect((await openHistory(page)).locator('time')).toHaveCount(2);
});

test('the preview follows advantage, keep rules and percentiles before any throw', async ({ page }) => {
  await page.goto('./');
  const preview = page.locator('.preview canvas');
  const advantage = mode(page, 'Avantage');
  await advantage.click();
  await expect(advantage).toBeChecked();
  await expect(preview).toHaveAttribute('data-dice-count', '2');
  await mode(page, 'Désavantage').click();
  await expect(advantage).not.toBeChecked();
  await expect(preview).toHaveAttribute('data-dice-count', '2');
  await mode(page, 'Normal').click();
  await expect(preview).toHaveAttribute('data-dice-count', '1');
  await formulaOf(page).fill('4d6kh3+2');
  await expect(preview).toHaveAttribute('data-dice-count', '4');
  await expect(advantage).toBeDisabled();
  await formulaOf(page).fill('d100');
  await expect(preview).toHaveAttribute('data-dice-count', '2');
  await formulaOf(page).fill('d0');
  await expect(page.locator('.preview')).toHaveCount(0);
  await expect((await openHistory(page)).locator('time')).toHaveCount(0);
});

test('rolls many dice, one of them again, then clears the table', async ({ page }) => {
  await page.goto('./');
  await formulaOf(page).fill('4d');
  await expect(page.getByRole('alert')).toBeVisible();
  const expression = '4d20 + 2d12 + 2d10 + d8 + d6';
  await formulaOf(page).fill(expression);
  await page.locator('.launch').click();
  await expect(card(page).locator('header')).toHaveText(expression);
  await expect(card(page).locator('button.fallen-die')).toHaveCount(10);
  const faces = await card(page).locator('.fallen-die b').allTextContents();
  await expect(total(page)).toHaveText(String(faces.reduce((sum, value) => sum + Number(value), 0)));
  await card(page).locator('button.fallen-die').last().click();
  await expect(card(page).locator('[data-dropped]')).toHaveText(faces[9]);
  await button(page, 'Effacer').click();
  await expect(card(page)).toHaveCount(0);
});

test('opens and rolls without a network once it has been seen', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.preview canvas')).toBeVisible();
  await page.locator('.launch').click();
  await expect(card(page)).toBeVisible();
});

test('the favourites go to another browser in a file', async ({ browser, page, baseURL }) => {
  await page.goto('./');
  await formulaOf(page).fill('2d6 + 3');
  await page.locator('.star').click();
  await page.locator('.favorites .typed').fill('Hache');
  await page.keyboard.press('Enter');
  await closeDrawer(page);
  await openPanel(page, 'Réglages');
  const waiting = page.waitForEvent('download');
  await page.getByRole('dialog').getByRole('button', { name: 'Sauvegarder' }).click();
  const download = await waiting;
  expect(download.suggestedFilename()).toMatch(/^chroniques-dice-\d{4}-\d\d-\d\d\.json$/);
  const buffer = await readFile(await download.path());

  const elsewhere = await browser.newPage({ viewport: page.viewportSize(), locale: 'en-US' });
  await elsewhere.goto(baseURL);
  // A first visit is in the language of the browser.
  await openPanel(elsewhere, 'Settings');
  const settings = elsewhere.getByRole('dialog', { name: 'Settings' });
  await expect(settings.getByRole('button', { name: 'Save' })).toBeDisabled();
  await settings.getByLabel('Restore').setInputFiles({ name: 'other.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(settings.getByRole('status')).toHaveText('This file is not a backup of Dice.');
  const file = { name: 'dice.json', mimeType: 'application/json', buffer };
  await settings.getByLabel('Restore').setInputFiles(file);
  await expect(settings.getByRole('status')).toHaveText('Favourites back: 1.');
  await settings.getByLabel('Restore').setInputFiles(file);
  await expect(settings.getByRole('status')).toHaveText('All of these favourites are here already.');
  await closeDrawer(elsewhere);
  await expect((await openList(elsewhere, 'Favourites', 'favorites')).getByRole('button', { name: /^Hache/ })).toBeVisible();
  await elsewhere.close();
});
