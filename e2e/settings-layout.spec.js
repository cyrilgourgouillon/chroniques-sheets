import {
  expect, field, openApp, test,
} from './fixtures.js';

test('changes the theme and reduced-motion preference and keeps them after reload', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Paramètres' }).click();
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

test('hides and restores a section from the layout settings', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Paramètres' }).click();
  const dialog = page.getByRole('dialog', { name: 'Paramètres de la fiche' });
  const layoutToggle = dialog.locator('summary').filter({ hasText: 'Disposition des blocs' });
  const hideWeapons = dialog.getByRole('button', { name: 'Masquer Armes' });

  await expect(hideWeapons).toBeHidden();
  await layoutToggle.click();
  await expect(hideWeapons).toBeVisible();
  await layoutToggle.click();
  await expect(hideWeapons).toBeHidden();
  await layoutToggle.click();
  await hideWeapons.click();
  await dialog.getByRole('button', { name: 'Terminé' }).click();
  await expect(page.locator('#section-armes')).toHaveCount(0);
  const navigation = page.getByRole('navigation', { name: 'Navigation dans la fiche' });
  await expect(navigation.getByRole('button', { name: 'Armes', exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Paramètres' }).click();
  const restoreWeapons = dialog.getByRole('button', { name: 'Ajouter Armes sur une colonne à gauche' });
  await expect(restoreWeapons).toBeHidden();
  await layoutToggle.click();
  await restoreWeapons.click();
  await page.getByRole('button', { name: 'Terminé' }).click();
  await expect(page.locator('#section-armes')).toBeVisible();
  await expect(navigation.getByRole('button', { name: 'Armes', exact: true })).toBeVisible();
});

test('reorders, moves and resets tiles in layout settings', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Paramètres' }).click();
  const dialog = page.getByRole('dialog', { name: 'Paramètres de la fiche' });
  await dialog.locator('summary').filter({ hasText: 'Disposition des blocs' }).click();

  await dialog.getByRole('button', { name: 'Descendre Sorts dans Colonne droite' }).click();
  const order = await dialog.locator('.settings-layout-zone-right .settings-tile-name strong').allTextContents();
  expect(order.indexOf('03')).toBeGreaterThan(order.indexOf('02'));

  await dialog.getByLabel('Largeur et emplacement de Armes').selectOption('bottom');
  await expect(dialog.getByRole('heading', { name: 'Sous les colonnes' }).locator('..')).toContainText('Armes');

  await dialog.getByRole('button', { name: 'Tout replier' }).click();
  await expect(dialog.getByRole('button', { name: 'Tout replier' })).toBeDisabled();
  await expect(page.locator('#section-armes .section-title')).toHaveAttribute('aria-expanded', 'false');
  await dialog.getByRole('button', { name: 'Tout déplier' }).click();
  await expect(page.locator('#section-armes .section-title')).toHaveAttribute('aria-expanded', 'true');

  await dialog.getByRole('button', { name: 'Terminé' }).click();
  const navigation = page.getByRole('navigation', { name: 'Navigation dans la fiche' });
  const orderAfterMove = await navigation.locator('.sheet-nav-link').evaluateAll((links) => links.map((link) => link.getAttribute('aria-label')));
  expect(orderAfterMove.indexOf('Sorts')).toBeGreaterThan(orderAfterMove.indexOf('Équipement'));
  expect(orderAfterMove.indexOf('Armes')).toBeGreaterThan(orderAfterMove.indexOf('Maîtrises'));

  await page.getByRole('button', { name: 'Paramètres' }).click();
  await dialog.locator('summary').filter({ hasText: 'Disposition des blocs' }).click();
  await dialog.getByRole('button', { name: 'Réinitialiser la configuration' }).click();
  await expect(dialog.getByRole('button', { name: 'Masquer Armes' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Terminé' }).click();
  await expect(page.locator('#section-armes')).toBeVisible();
});

test('changes textarea mode and compact list display', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Paramètres' }).click();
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
