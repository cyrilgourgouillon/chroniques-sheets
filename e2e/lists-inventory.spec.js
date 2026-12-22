import {
  expect, field, openApp, SHEET_FIXTURE, test,
} from './fixtures.js';

test('edits the main lists and persists their rows', async ({ page }) => {
  await openApp(page);

  await field(page, 'arme1_nom').fill('Marteau de guerre');
  await field(page, 'arme1_degats_de').fill('1d10');
  await field(page, 'sort1_nom').fill('Projectile magique');
  await field(page, 'inventaire1_nom').fill('Potion supérieure');
  const inventoryRow = page.getByRole('table', { name: 'Inventaire' }).getByRole('row').nth(1);
  await inventoryRow.getByRole('button', { name: 'Augmenter la quantité de Potion supérieure' }).click();
  await inventoryRow.getByRole('button', { name: 'Augmenter la quantité de Potion supérieure' }).click();
  await expect(inventoryRow.locator('output')).toHaveText('4');
  await field(page, 'quete1_titre').fill('Défendre le village');
  const questCard = field(page, 'quete1_titre').locator('xpath=ancestor::article[contains(@class, "quest-card")]');
  await questCard.locator('select').selectOption('terminee');

  await page.getByRole('button', { name: 'Ajouter une arme' }).click();
  await field(page, 'arme2_nom').fill('Arc long');
  await page.getByRole('button', { name: 'Ajouter un objet' }).click();
  await field(page, 'inventaire2_nom').fill('Corde');

  await page.reload();
  await expect(field(page, 'arme1_nom')).toHaveValue('Marteau de guerre');
  await expect(field(page, 'arme2_nom')).toHaveValue('Arc long');
  await expect(field(page, 'sort1_nom')).toHaveValue('Projectile magique');
  await expect(field(page, 'inventaire2_nom')).toHaveValue('Corde');
  await expect(page.getByRole('table', { name: 'Inventaire' }).getByRole('row').nth(1).locator('output')).toHaveText('4');
  await expect(field(page, 'quete1_titre').locator('xpath=ancestor::article[contains(@class, "quest-card")]')).toHaveAttribute('data-statut', 'terminee');
});

test('adds, removes and folds list rows', async ({ page }) => {
  await openApp(page);

  const weapons = page.locator('#section-armes');
  await page.getByRole('button', { name: 'Ajouter une arme' }).click();
  await expect(field(page, 'arme2_nom')).toBeVisible();
  await page.getByRole('button', { name: 'Supprimer l\'arme 2' }).click();
  await expect(field(page, 'arme2_nom')).toHaveCount(0);

  await weapons.getByRole('button', { name: 'Tout replier' }).click();
  await expect(weapons.getByRole('button', { name: 'Déplier l\'arme 1' })).toBeVisible();
  await expect(weapons.getByText('Total attaque')).toHaveCount(0);
  await weapons.getByRole('button', { name: 'Tout déplier' }).click();
  await expect(weapons.getByText('Total attaque')).toBeVisible();
});

const LISTS = {
  armes_lignes: '3', arme1_nom: 'Épée', arme1_replie: 'true', arme2_nom: 'Arc', arme3_nom: 'Dague',
  sorts_lignes: '4', sort1_nom: 'Bouclier', sort1_niveau: '1', sort2_nom: 'Lumière', sort2_niveau: '0', sort3_nom: 'Hâte', sort3_niveau: '3', sort4_nom: 'Sommeil', sort4_niveau: '1',
  inventaire_lignes: '3', inventaire1_nom: 'Potion', inventaire2_nom: 'Corde', inventaire3_nom: 'Torche',
};

async function openLists(page) {
  await page.addInitScript((sheet) => {
    if (!localStorage.getItem('perso_characters')) localStorage.setItem('perso_sheet', JSON.stringify(sheet));
  }, { ...SHEET_FIXTURE, ...LISTS });
  await openApp(page);
}
const names = (page, prefix, count) => page.evaluate(([list, length]) => Array.from({ length }, (_, row) => (
  document.querySelector(`[data-field="${list}${row + 1}_nom"]`)?.value)), [prefix, count]);

test('drags a row by its grip, or gives it back with Escape', async ({ page, isMobile }) => {
  test.skip(isMobile, 'tested with a finger below');
  await openLists(page);
  const grip = page.getByRole('button', { name: 'Déplacer Dague', exact: true });
  const press = async () => {
    await grip.scrollIntoViewIfNeeded();
    const place = await grip.boundingBox();
    const [x, y] = [place.x + 15, place.y + 18];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 8, { steps: 2 });
    // The rows shrink to their titles, and the held one stays under the pointer.
    const held = await page.locator('.sortable-titles [data-held]').boundingBox();
    expect(held.y).toBeLessThanOrEqual(y + 8);
    expect(held.y + held.height).toBeGreaterThanOrEqual(y + 8);
    await page.mouse.move(x, y - 130, { steps: 6 });
  };
  await press();
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect(await names(page, 'arme', 3)).toEqual(['Épée', 'Arc', 'Dague']);
  await press();
  await page.mouse.up();
  await expect.poll(() => names(page, 'arme', 3)).toEqual(['Dague', 'Épée', 'Arc']);
  await expect(grip).toBeFocused();
  // Everything the row holds follows, such as its folding.
  await expect(page.getByRole('button', { name: 'Déplier l\'arme 2' })).toBeVisible();
  await page.reload();
  await expect(field(page, 'arme1_nom')).toHaveValue('Dague');
});

test('drags a row with a finger', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'needs a touch screen');
  await openLists(page);
  const grip = page.getByRole('button', { name: 'Déplacer Potion', exact: true });
  await grip.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const { x, y } = await grip.boundingBox();
  const client = await page.context().newCDPSession(page);
  const touch = (type, points) => client.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  await touch('touchStart', [{ x: x + 12, y: y + 18 }]);
  for (let step = 1; step <= 9; step += 1) {
    await touch('touchMove', [{ x: x + 14, y: y + 18 + step * 7 }]);
  }
  await expect(page.locator('.sortable-ghost')).toHaveText('Potion');
  await touch('touchEnd', []);
  await expect.poll(() => names(page, 'inventaire', 3)).toEqual(['Corde', 'Potion', 'Torche']);
});

test('moves rows with the arrow keys and the menu, next to their visible neighbours', async ({ page }) => {
  await openLists(page);
  const move = (name) => page.getByRole('button', { name: `Déplacer ${name}`, exact: true });
  await move('Épée').press('ArrowDown');
  expect(await names(page, 'arme', 3)).toEqual(['Arc', 'Épée', 'Dague']);
  await expect(move('Épée')).toBeFocused();
  await page.keyboard.press('End');
  expect(await names(page, 'arme', 3)).toEqual(['Arc', 'Dague', 'Épée']);

  await move('Torche').click();
  const menu = page.getByRole('menu', { name: 'Déplacer Torche' });
  await expect(menu.getByRole('menuitem', { name: 'Descendre' })).toBeDisabled();
  await menu.getByRole('menuitem', { name: 'Tout en haut' }).click();
  await expect(menu).toHaveCount(0);
  expect(await names(page, 'inventaire', 3)).toEqual(['Torche', 'Potion', 'Corde']);

  // With a filter, Sommeil goes above Bouclier. The hidden spells keep their order.
  await page.getByRole('group', { name: 'Filtres de sorts' }).getByLabel('Niveau').selectOption('1');
  await move('Sommeil').press('ArrowUp');
  await page.getByRole('group', { name: 'Filtres de sorts' }).getByLabel('Niveau').selectOption('all');
  expect(await names(page, 'sort', 4)).toEqual(['Sommeil', 'Bouclier', 'Lumière', 'Hâte']);
});

test('updates money with quick adjustments and keeps direct edits', async ({ page }) => {
  await openApp(page);

  await field(page, 'po').fill('10');
  const group = page.getByRole('group', { name: 'Ajustement rapide des pièces' });
  await group.getByLabel('Quantité').fill('4');
  await group.getByLabel('Pièce').selectOption('pa');
  await group.getByRole('button', { name: 'Ajouter' }).click();
  await expect(field(page, 'pa')).toHaveValue('4');

  await group.getByRole('button', { name: 'Retirer' }).click();
  await expect(field(page, 'pa')).toHaveValue('0');

  await page.reload();
  await expect(field(page, 'po')).toHaveValue('10');
});
