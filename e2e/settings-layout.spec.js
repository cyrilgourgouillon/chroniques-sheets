import {
  clickToolbarAction, expect, field, openApp, test,
} from './fixtures.js';

test('changes the theme and reduced-motion preference and keeps them after reload', async ({ page }) => {
  await openApp(page);
  await clickToolbarAction(page, 'Paramètres');
  const dialog = page.getByRole('dialog', { name: 'Paramètres de la fiche' });

  await dialog.getByLabel('Apparence de la fiche').selectOption('wizard');
  await dialog.getByLabel('Réduire les animations').check();
  await dialog.getByRole('button', { name: 'Terminé' }).click();

  await expect(page.locator('main')).toHaveAttribute('data-theme', 'wizard');
  await expect(page.locator('html')).toHaveAttribute('data-reduce-motion', 'true');
  await page.reload();
  await expect(page.locator('main')).toHaveAttribute('data-theme', 'wizard');
  await expect(page.locator('html')).toHaveAttribute('data-reduce-motion', 'true');
});

const board = (page) => page.getByRole('dialog', { name: 'Organiser les blocs' });
const blocks = (page, zone) => board(page).getByRole('region', { name: zone, exact: true }).locator('[data-tile]').evaluateAll((tiles) => tiles.map((tile) => tile.dataset.tile));

async function openBoard(page) {
  await clickToolbarAction(page, 'Paramètres');
  await page.getByRole('dialog', { name: 'Paramètres de la fiche' }).getByRole('button', { name: /^Organiser les blocs/ }).click();
  await expect(board(page)).toBeVisible();
}

test('hides and restores a block', async ({ page }) => {
  await openApp(page);
  await openBoard(page);
  await board(page).getByRole('button', { name: 'Masquer Armes' }).click();
  expect(await blocks(page, 'Blocs masqués')).toEqual(['armes']);
  await expect(page.locator('#section-armes')).toHaveCount(0);
  const sectionShortcut = page.locator('#sheet-section-list button[aria-controls="section-armes"]');
  await expect(sectionShortcut).toHaveCount(0);

  await board(page).getByRole('button', { name: 'Afficher Armes', exact: true }).click();
  expect(await blocks(page, 'Colonne gauche')).toEqual(['combat', 'capacites', 'pieces', 'armes']);
  await expect(sectionShortcut).toHaveCount(1);
  // Closing goes back to the settings it came from.
  await board(page).getByRole('button', { name: 'Terminé' }).click();
  await page.getByRole('dialog', { name: 'Paramètres de la fiche' }).getByRole('button', { name: 'Terminé' }).click();
  await expect(page.locator('#section-armes')).toBeVisible();
});

test('drags a block to another column, and gives it back with Escape', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a finger drags by the grip, tested below');
  await openApp(page);
  await openBoard(page);
  const drag = async (block, target) => {
    const from = await board(page).locator(`[data-tile="${block}"]`).boundingBox();
    const to = await board(page).locator(target).boundingBox();
    await page.mouse.move(from.x + 80, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + 6, { steps: 8 });
  };
  await drag('armes', '[data-tile="sorts"]');
  await expect(board(page).locator('.layout-ghost')).toHaveText('Armes');
  await page.mouse.up();
  expect(await blocks(page, 'Colonne droite')).toEqual(['emplacements_sorts', 'armes', 'sorts', 'equipement', 'maitrises']);
  await expect(board(page).getByRole('status')).toHaveText('Armes : Colonne droite, position 2 sur 5');
  await expect(page.locator('.tile-column[data-side="right"] #section-armes')).toHaveCount(1);

  await drag('notes', '[data-tile="combat"]');
  expect(await blocks(page, 'Colonne gauche')).toContain('notes');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(board(page)).toBeVisible();
  expect(await blocks(page, 'Sous les colonnes')).toEqual(['notes', 'quetes']);

  // The skills need the whole width.
  await drag('caracteristiques', '[data-tile="combat"]');
  await expect(board(page).getByText('Ce bloc a besoin de toute la largeur')).toBeVisible();
  await page.mouse.up();
  expect(await blocks(page, 'Au-dessus des colonnes')).toEqual(['header', 'caracteristiques']);
});

test('drags a block by its grip with a finger', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'needs a touch screen');
  await openApp(page);
  await openBoard(page);
  const grip = await board(page).getByRole('button', { name: 'Déplacer Combat' }).boundingBox();
  const target = await board(page).locator('[data-tile="equipement"]').boundingBox();
  const client = await page.context().newCDPSession(page);
  const touch = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints });
  const [startX, startY, endX, endY] = [grip.x + 15, grip.y + 20, target.x + 40, target.y + 4];
  await touch('touchStart', [{ x: startX, y: startY }]);
  for (let step = 1; step <= 8; step += 1) {
    await touch('touchMove', [{ x: startX + ((endX - startX) * step) / 8, y: startY + ((endY - startY) * step) / 8 }]);
  }
  await touch('touchEnd', []);
  await expect.poll(() => blocks(page, 'Colonne droite')).toEqual(['emplacements_sorts', 'sorts', 'combat', 'equipement', 'maitrises']);
});

test('moves blocks step by step, with the arrows or the buttons, and resets', async ({ page }) => {
  await openApp(page);
  await openBoard(page);
  const grip = board(page).getByRole('button', { name: 'Déplacer Sorts' });
  await grip.focus();
  await grip.press('ArrowDown');
  await expect(grip).toBeFocused();
  expect(await blocks(page, 'Colonne droite')).toEqual(['emplacements_sorts', 'equipement', 'sorts', 'maitrises']);
  await grip.press('ArrowLeft');
  await expect(grip).toBeFocused();
  expect(await blocks(page, 'Colonne gauche')).toEqual(['combat', 'armes', 'sorts', 'capacites', 'pieces']);

  await board(page).getByRole('button', { name: 'Pièces', exact: true }).click();
  const steps = board(page).getByRole('group', { name: 'Déplacer Pièces' });
  await expect(steps.getByRole('button', { name: 'Mettre Pièces à gauche' })).toBeDisabled();
  await steps.getByRole('button', { name: 'Descendre Pièces' }).click();
  expect(await blocks(page, 'Sous les colonnes')).toEqual(['pieces', 'notes', 'quetes']);

  await board(page).getByRole('button', { name: 'Tout replier' }).click();
  await expect(board(page).getByRole('button', { name: 'Tout replier' })).toBeDisabled();
  await expect(page.locator('#section-armes .section-title')).toHaveAttribute('aria-expanded', 'false');
  await board(page).getByRole('button', { name: 'Tout déplier' }).click();
  await expect(page.locator('#section-armes .section-title')).toHaveAttribute('aria-expanded', 'true');
  const sections = await page.locator('#sheet-section-list button').evaluateAll((links) => links.map((link) => link.getAttribute('aria-label')));
  expect(sections.indexOf('Pièces')).toBeGreaterThan(sections.indexOf('Maîtrises'));

  await page.reload();
  await openBoard(page);
  expect(await blocks(page, 'Sous les colonnes')).toEqual(['pieces', 'notes', 'quetes']);
  await board(page).getByRole('button', { name: 'Disposition par défaut' }).click();
  expect(await blocks(page, 'Colonne gauche')).toEqual(['combat', 'armes', 'capacites', 'pieces']);
});

test('changes textarea mode and compact list display', async ({ page }) => {
  await openApp(page);
  await clickToolbarAction(page, 'Paramètres');
  const dialog = page.getByRole('dialog', { name: 'Paramètres de la fiche' });

  await dialog.getByLabel('Mode d’affichage par défaut').selectOption('visual');
  await dialog.getByRole('checkbox', { name: 'Armes', exact: true }).check();
  await dialog.getByRole('checkbox', { name: 'Sorts mineurs et sorts préparés' }).check();
  await dialog.getByRole('button', { name: 'Terminé' }).click();

  await expect(page.locator('#section-armes .weapon-list')).toHaveClass(/compact-list/);
  await expect(page.locator('#section-sorts .spell-list')).toHaveClass(/compact-list/);

  const notes = page.locator('#section-notes');
  await expect(notes.locator('.markdown-field')).toHaveAttribute('data-mode', 'visual');
  await expect(notes.locator('.markdown-preview')).not.toHaveAttribute('aria-hidden', 'true');
});

test('edits the avatar and keeps preferences after reload', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: "Ouvrir l'apparence du personnage" }).click();
  const appearance = page.getByRole('dialog', { name: 'Apparence' });
  await appearance.getByRole('button', { name: 'Féminin' }).click();
  const ancestry = appearance.getByLabel('Race du sprite');
  await expect(ancestry).toHaveValue('auto');
  await expect(ancestry.locator('option[value^="half-"]')).toHaveCount(0);
  await ancestry.selectOption('elf');
  const hairColor = appearance.getByLabel('Couleur des cheveux');
  await expect(hairColor).toHaveValue('default');
  const avatar = appearance.getByRole('img', { name: 'Avatar pixel art : Elfe' });
  await expect(avatar.locator('[fill="#355f49"]').first()).toBeVisible();
  await hairColor.selectOption('blond');
  await expect(avatar.locator('[fill="#d6b15e"]').first()).toBeVisible();
  await appearance.getByRole('button', { name: 'Tenue' }).click();
  await appearance.getByLabel('Haut', { exact: true }).selectOption('coat');
  await appearance.getByLabel('Pantalon', { exact: true }).selectOption('kilt');
  await appearance.getByRole('group', { name: 'Couleur du haut' })
    .getByRole('button', { name: 'Bleu nuit' }).click();
  await expect(avatar.locator('[fill="#34497e"]').first()).toBeVisible();
  await appearance.getByRole('button', { name: 'Accessoires' }).click();
  await appearance.getByLabel('Chapeau', { exact: true }).selectOption('helmet');
  await appearance.getByLabel('Arme').selectOption('bow');
  await appearance.getByRole('button', { name: 'Fermer l’apparence' }).click();

  await page.reload();
  await page.getByRole('button', { name: "Ouvrir l'apparence du personnage" }).click();
  const reopened = page.getByRole('dialog', { name: 'Apparence' });
  await expect(reopened.getByRole('button', { name: 'Féminin' })).toHaveAttribute('aria-pressed', 'true');
  await expect(reopened.getByLabel('Race du sprite')).toHaveValue('elf');
  await expect(reopened.getByLabel('Couleur des cheveux')).toHaveValue('blond');
  const savedAvatar = reopened.getByRole('img', { name: 'Avatar pixel art : Elfe' });
  await expect(savedAvatar.locator('[fill="#d6b15e"]').first()).toBeVisible();
  await reopened.getByLabel('Couleur des cheveux').selectOption('default');
  await expect(savedAvatar.locator('[fill="#355f49"]').first()).toBeVisible();
  await reopened.getByRole('button', { name: 'Tenue' }).click();
  await expect(reopened.getByLabel('Haut', { exact: true })).toHaveValue('coat');
  await expect(reopened.getByLabel('Pantalon', { exact: true })).toHaveValue('kilt');
  await expect(reopened.getByRole('group', { name: 'Couleur du haut' })
    .getByRole('button', { name: 'Bleu nuit' })).toHaveAttribute('aria-pressed', 'true');
  await reopened.getByRole('button', { name: 'Accessoires' }).click();
  await expect(reopened.getByLabel('Chapeau', { exact: true })).toHaveValue('helmet');
  await expect(reopened.getByLabel('Arme')).toHaveValue('bow');
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');
});
