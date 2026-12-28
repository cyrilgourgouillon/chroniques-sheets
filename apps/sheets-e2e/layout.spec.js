import {
  ANY_SCREEN, clickToolbarAction, expect, expectSaved, openApp, openChapter, openSettings, readActiveCharacter, rename, restingBox, test,
} from './fixtures.js';

const settings = (page) => page.getByRole('dialog', { name: 'Paramètres de la fiche' });
const board = (page) => settings(page).getByRole('tabpanel', { name: 'Organiser' });
const blocks = (page, zone) => board(page).getByRole('region', { name: zone, exact: true }).locator('[data-tile]').evaluateAll((tiles) => tiles.map((tile) => tile.dataset.tile));

/** The hue of the band, from its dark side: blue for a wizard, red for a fighter. */
const bandIsBlue = (page) => page.locator('#sheet-band > canvas').evaluate((canvas) => {
  const [red, , blue] = canvas.getContext('2d').getImageData(canvas.width * 0.7, canvas.height / 2, 1, 1).data;
  return blue > red;
});

test('only fetches the letters that the page is written with', ANY_SCREEN, async ({ page }) => {
  const fonts = [];
  page.on('request', (request) => { if (request.resourceType() === 'font') fonts.push(request.url()); });
  await openApp(page);
  await page.evaluate(() => document.fonts.ready);
  expect(fonts.length).toBeGreaterThan(0);
  expect(fonts.filter((url) => url.includes('latin-ext'))).toEqual([]);
});

test('nothing of the abilities is cut on the smallest phones', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a phone alone is that narrow');
  await page.setViewportSize({ width: 320, height: 568 });
  await openApp(page);
  await openChapter(page, 'Tests');
  const past = await page.locator('.ability').evaluateAll((cards) => cards.flatMap((card) => {
    const edge = card.getBoundingClientRect().right;
    return [...card.querySelectorAll('*')].filter((part) => part.getBoundingClientRect().right > edge).map((part) => part.textContent);
  }));
  expect(past).toEqual([]);
});

test('keeps the theme with the character and reduced motion with the browser', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  expect(await bandIsBlue(page)).toBe(false);
  await openSettings(page);
  await settings(page).getByRole('radio', { name: 'Magicien' }).check();
  expect(await bandIsBlue(page)).toBe(true);
  await settings(page).getByRole('tab', { name: 'Affichage' }).click();
  await settings(page).getByRole('switch', { name: 'Réduire les animations' }).check();
  await settings(page).getByRole('button', { name: 'Terminé' }).click();
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'wizard');
  expect(await bandIsBlue(page)).toBe(true);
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
  // The window is as large as before, whatever it shows.
  const { height } = await restingBox(settings(page));
  await tab('Apparence').click();
  await settings(page).getByRole('button', { name: 'Tous les thèmes' }).click();
  const shown = settings(page).getByRole('tabpanel');
  await shown.evaluate((element) => element.scrollTo(0, 400));
  await tab('Lancers').click();
  expect(await shown.evaluate((element) => element.scrollTop)).toBe(0);
  expect((await settings(page).boundingBox()).height).toBe(height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

/** Between the last thing said of the character and the search: negative, one is over the other. */
const roomInBar = (page) => page.locator('.bar-in').evaluate((bar) => {
  const seen = [...bar.querySelectorAll('.bar-who > *')].map((part) => part.getBoundingClientRect()).filter(({ width }) => width > 0);
  return Math.round(bar.querySelector('.search').getBoundingClientRect().left - Math.max(...seen.map(({ right }) => right)));
});

test('the top bar never lays the search over the hit points, even beside the JSON editor', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone has a bar of its own');
  await openApp(page);
  await rename(page, 'Maraline de Hautecombe-la-Vieille');
  const scrolledDown = async () => {
    await page.evaluate(() => window.scrollTo(0, 900));
    await expect(page.locator('.bar')).toHaveAttribute('data-brief', 'true');
  };
  for (const width of [768, 900, 1001, 1100, 1101, 1240, 1440]) {
    await page.setViewportSize({ width, height: 700 });
    await scrolledDown();
    expect(await roomInBar(page), `${width} px`).toBeGreaterThan(0);
  }
  await clickToolbarAction(page, 'Fichier');
  await page.getByRole('button', { name: /éditeur JSON/ }).click();
  for (const width of [1200, 1440, 1700, 1920]) {
    await page.setViewportSize({ width, height: 700 });
    await scrolledDown();
    expect(await roomInBar(page), `${width} px, with the editor`).toBeGreaterThan(0);
  }
  // Reduced to its icon, the search opens when it is used.
  await page.setViewportSize({ width: 1200, height: 700 });
  await page.keyboard.press('Escape');
  await page.locator('.search > label').click();
  await page.keyboard.type('init');
  const list = await page.locator('.palette').boundingBox();
  expect(list.x).toBeGreaterThanOrEqual(0);
});
