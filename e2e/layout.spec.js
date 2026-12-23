import {
  clickToolbarAction, expect, expectSaved, openApp, readActiveCharacter, restingBox, test,
} from './fixtures.js';

const settings = (page) => page.getByRole('dialog', { name: 'Paramètres de la fiche' });
const board = (page) => page.getByRole('dialog', { name: 'Organiser les blocs' });
const blocks = (page, zone) => board(page).getByRole('region', { name: zone, exact: true }).locator('[data-tile]').evaluateAll((tiles) => tiles.map((tile) => tile.dataset.tile));

async function openBoard(page) {
  await clickToolbarAction(page, 'Paramètres');
  await settings(page).getByRole('button', { name: /^Organiser les blocs/ }).click();
  await expect(board(page)).toBeVisible();
}

/** The hue of the band, from its dark side: blue for a wizard, red for a fighter. */
const bandIsBlue = (page) => page.locator('#sheet-band > canvas').evaluate((canvas) => {
  const [red, , blue] = canvas.getContext('2d').getImageData(canvas.width * 0.7, canvas.height / 2, 1, 1).data;
  return blue > red;
});

test('keeps the theme with the character and reduced motion with the browser', async ({ page }) => {
  await openApp(page);
  expect(await bandIsBlue(page)).toBe(false);
  await clickToolbarAction(page, 'Paramètres');
  await settings(page).getByRole('radio', { name: 'Magicien' }).check();
  expect(await bandIsBlue(page)).toBe(true);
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
  await openBoard(page);
  await restingBox(board(page));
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
  // Closing goes back to the settings it came from.
  await board(page).getByRole('button', { name: 'Terminé' }).click();
  await expect(settings(page)).toBeVisible();
});
