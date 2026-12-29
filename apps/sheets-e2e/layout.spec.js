import {
  ANY_SCREEN, clickToolbarAction, expect, expectSaved, openApp, openSettings, readActiveCharacter, restingBox, test,
} from './fixtures.js';

const settings = (page) => page.getByRole('dialog', { name: 'Paramètres de la fiche' });
const board = (page) => settings(page).getByRole('tabpanel', { name: 'Organiser' });
const blocks = (page, zone) => board(page).getByRole('region', { name: zone, exact: true }).locator('[data-tile]').evaluateAll((tiles) => tiles.map((tile) => tile.dataset.tile));

test('only fetches the letters that the page is written with', ANY_SCREEN, async ({ page }) => {
  const fonts = [];
  page.on('request', (request) => { if (request.resourceType() === 'font') fonts.push(request.url()); });
  await openApp(page);
  await page.evaluate(() => document.fonts.ready);
  expect(fonts.length).toBeGreaterThan(0);
  expect(fonts.filter((url) => url.includes('latin-ext'))).toEqual([]);
});

test('keeps the theme with the character and reduced motion with the browser', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  await openSettings(page);
  await settings(page).getByRole('radio', { name: 'Magicien' }).check();
  await settings(page).getByRole('tab', { name: 'Affichage' }).click();
  await settings(page).getByRole('switch', { name: 'Réduire les animations' }).check();
  await settings(page).getByRole('button', { name: 'Terminé' }).click();
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'wizard');
  await expect(page.locator('html')).toHaveAttribute('data-reduce-motion', 'true');
  await expectSaved(page, { theme: 'wizard' });
});

test('moves a block by hand, hides another, and goes back to the default page', async ({ page, isMobile }) => {
  await openApp(page);
  await openSettings(page, 'Organiser');
  await restingBox(settings(page));
  const grip = await board(page).getByRole('button', { name: 'Déplacer Attaques' }).boundingBox();
  const target = await board(page).locator('[data-tile="equipement"]').boundingBox();
  const [startX, startY, endX, endY] = [grip.x + 14, grip.y + grip.height / 2, target.x + 40, target.y + 4];
  if (isMobile) {
    const client = await page.context().newCDPSession(page);
    const touch = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints });
    await touch('touchStart', [{ x: startX, y: startY }]);
    for (let step = 1; step <= 8; step += 1) {
      await touch('touchMove', [{ x: startX + ((endX - startX) * step) / 8, y: startY + ((endY - startY) * step) / 8 }]);
    }
    await touch('touchEnd', []);
  } else {
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(endX, endY, { steps: 8 });
    await expect(board(page).locator('.layout-ghost')).toHaveText('Attaques');
    await page.mouse.up();
  }
  await expect.poll(async () => (await blocks(page, 'Colonne droite')).slice(0, 3)).toEqual(['sorts', 'armes', 'equipement']);

  await board(page).getByRole('button', { name: 'Déplacer Attaques' }).press('ArrowUp');
  await expect.poll(async () => (await blocks(page, 'Colonne droite'))[0]).toBe('armes');
  await board(page).getByRole('button', { name: 'Masquer Quêtes' }).click();
  await expect.poll(() => blocks(page, 'Blocs masqués')).toEqual(['quetes']);
  await expect(page.locator('#section-quetes')).toHaveCount(0);

  // Older versions read the same page in the file.
  await expect.poll(async () => {
    const { tile_layout: saved } = await readActiveCharacter(page);
    return [saved?.right.slice(0, 3), saved && Object.values(saved).flat().includes('quetes')];
  }).toEqual([['armes', 'emplacements_sorts', 'sorts'], false]);

  await board(page).getByRole('button', { name: 'Disposition par défaut' }).click();
  await expect(page.locator('#section-quetes')).toHaveCount(1);
  await settings(page).getByRole('button', { name: 'Terminé' }).click();
  // Its key leads straight to it.
  await page.keyboard.press('b');
  await expect(board(page)).toBeVisible();
});

test('goes through the settings with the arrows, and each page starts from its top', async ({ page }) => {
  await openApp(page);
  await clickToolbarAction(page, 'Paramètres');
  const tab = (name) => settings(page).getByRole('tab', { name, exact: true });
  await expect(tab('Apparence')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(tab('Affichage')).toBeFocused();
  await expect(tab('Affichage')).toHaveAttribute('aria-selected', 'true');
  await expect(settings(page).getByRole('tabpanel', { name: 'Affichage' }).getByRole('radio', { name: 'English' })).toBeVisible();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowUp');
  await expect(tab('Organiser')).toBeFocused();
  // One stop for all of them: the next one is in the page.
  await page.keyboard.press('Shift+Tab');
  await expect(settings(page).getByRole('button', { name: 'Fermer les paramètres' })).toBeFocused();
  await tab('Apparence').click();
  await settings(page).getByRole('button', { name: 'Tous les thèmes' }).click();
  const shown = settings(page).getByRole('tabpanel');
  await shown.evaluate((element) => element.scrollTo(0, 400));
  await tab('Lancers').click();
  expect(await shown.evaluate((element) => element.scrollTop)).toBe(0);
});
