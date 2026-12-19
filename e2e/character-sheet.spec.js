import {
  expect, field, openApp, test,
} from './fixtures.js';

test('edits identity and abilities, calculates derived values, and restores after reload', async ({ page }) => {
  await openApp(page);

  await expect(page.locator('.stat-card[data-ability="force"] .stat-mod')).toHaveText('+3');
  await expect(page.locator('[data-skill="perception"] .skill-bonus')).toHaveText('+4');
  await expect(field(page, 'initiative')).toHaveAttribute('placeholder', '+2');

  await field(page, 'nom_personnage').fill('Kaela des Brumes');
  await field(page, 'force').fill('18');
  await expect(page.locator('.stat-card[data-ability="force"] .stat-mod')).toHaveText('+4');
  await expect(page.locator('.stat-card[data-ability="force"] .save-item input[type="checkbox"]')).toBeChecked();

  await page.reload();
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela des Brumes');
  await expect(field(page, 'force')).toHaveValue('18');
});

test('manages death saves, inspiration, level and experience', async ({ page }) => {
  await openApp(page);

  await page.getByRole('checkbox', { name: 'Succès 2' }).check();
  await page.getByRole('checkbox', { name: 'Échecs 3' }).check();
  await page.getByRole('checkbox', { name: 'Inspiration' }).check();
  await field(page, 'niveau').fill('6');
  await field(page, 'px').fill('14000');

  await expect(page.locator('.stat-card[data-ability="force"] .save-item')).toContainText('+6');
  await expect(page.getByRole('checkbox', { name: 'Succès 2' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Échecs 3' })).toBeChecked();

  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Succès 2' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Inspiration' })).toBeChecked();
  await expect(field(page, 'niveau')).toHaveValue('6');
});

test('edits, folds and restores the four personality fields', async ({ page }) => {
  await openApp(page);

  const fields = [
    ['Traits de personnalité', 'Je tiens parole.\nJe garde mon calme.'],
    ['Idéaux', 'Personne ne reste derrière.'],
    ['Liens', 'Mon ancienne compagnie.'],
    ['Défauts', 'Je refuse de demander de l’aide.'],
  ];
  const personality = page.getByRole('region', { name: 'Personnalité' });
  const toggle = personality.getByRole('button', { name: 'Personnalité', exact: true });
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  for (const [label, value] of fields) {
    await personality.getByRole('textbox', { name: label }).fill(value);
  }

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(personality.getByRole('textbox')).toHaveCount(0);

  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  for (const [label, value] of fields) {
    await expect(personality.getByRole('textbox', { name: label })).toHaveValue(value);
  }

  await page.reload();
  for (const [label, value] of fields) {
    await expect(personality.getByRole('textbox', { name: label })).toHaveValue(value);
  }
});

test('adjusts hit points through temp HP, healing and temporary HP', async ({ page }) => {
  await openApp(page);

  await page.getByLabel('Quantité', { exact: true }).first().fill('7');
  await page.getByRole('button', { name: 'Définir les points de vie temporaires' }).click();
  await expect(field(page, 'points_vie_temp')).toHaveValue('7');

  await page.getByLabel('Quantité', { exact: true }).first().fill('3');
  await page.getByRole('button', { name: 'Appliquer des dégâts' }).click();
  await expect(field(page, 'points_vie_temp')).toHaveValue('4');
  await expect(field(page, 'points_vie_actuel')).toHaveValue('20');

  await page.getByRole('button', { name: 'Soigner les points de vie' }).click();
  await expect(field(page, 'points_vie_actuel')).toHaveValue('23');

  await page.getByLabel('Quantité', { exact: true }).first().fill('99');
  await page.getByRole('button', { name: 'Soigner les points de vie' }).click();
  await expect(field(page, 'points_vie_actuel')).toHaveValue('42');
});

test('confirms a long rest and restores all long-rest resources', async ({ page }) => {
  await openApp(page);

  await page.getByLabel('Quantité', { exact: true }).first().fill('8');
  await page.getByRole('button', { name: 'Appliquer des dégâts' }).click();
  await expect(field(page, 'points_vie_temp')).toHaveValue('0');
  await expect(field(page, 'points_vie_actuel')).toHaveValue('17');

  await page.getByRole('button', { name: /Repos long/ }).click();
  const restDialog = page.getByRole('dialog', { name: /Repos long/ });
  await expect(restDialog).toBeVisible();
  await restDialog.getByRole('button', { name: 'Annuler' }).click();
  await expect(field(page, 'points_vie_actuel')).toHaveValue('17');

  await page.getByRole('button', { name: /Repos long/ }).click();
  await page.getByRole('button', { name: 'Confirmer le repos' }).click();
  await expect(field(page, 'points_vie_actuel')).toHaveValue('42');
  await expect(field(page, 'points_vie_temp')).toHaveValue('');
  await expect(field(page, 'des_vie')).toHaveValue('5');
  await expect(page.getByRole('group', { name: 'Usages · Second souffle' })).toContainText('1 / 1');
  await expect(page.getByLabel('Emplacement de sort niveau 1').first()).not.toBeChecked();
});

test('confirms a short rest and restores only short-rest resources', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: /Repos court/ }).click();
  const restDialog = page.getByRole('dialog', { name: /Repos court/ });
  await expect(restDialog).toContainText('Second souffle');
  await restDialog.getByRole('button', { name: 'Confirmer le repos' }).click();

  await expect(page.getByRole('checkbox', { name: 'Succès 1' })).not.toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Échecs 1' })).not.toBeChecked();
  await expect(page.getByRole('group', { name: 'Usages · Second souffle' })).toContainText('1 / 1');
  await expect(page.getByLabel('Emplacement de sort niveau 1').first()).toBeChecked();
  await expect(field(page, 'points_vie_actuel')).toHaveValue('20');
});

test('shares an individual feature counter with combat and previews partial recovery', async ({ page }) => {
  await openApp(page);

  await field(page, 'capacite1').fill('Forme sauvage');
  const section = page.locator('#section-capacites');
  const counter = page.getByRole('group', { name: 'Usages · Forme sauvage' });
  await expect(counter).toContainText('0 / 1');
  await section.getByLabel('Usages max.').fill('3');
  await section.getByRole('combobox', { name: 'Repos court', exact: true }).selectOption('partial');
  await section.getByLabel('Usages récupérés · Repos court').fill('1');
  await section.getByRole('combobox', { name: 'Repos long', exact: true }).selectOption('all');
  await expect(counter).toContainText('2 / 3');

  await section.getByRole('button', { name: 'Replier la capacité 1' }).click();
  await expect(counter).toBeVisible();
  await expect(section.getByLabel('Usages max.')).toHaveCount(0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.locator('#btn-combat').click();
  const spend = counter.getByRole('button', { name: 'Utiliser Forme sauvage' });
  await spend.click();
  await spend.click();
  await expect(counter).toContainText('0 / 3');
  await expect(spend).toBeDisabled();
  await counter.getByRole('button', { name: 'Rendre un usage à Forme sauvage' }).click();
  await expect(counter).toContainText('1 / 3');

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.getByRole('button', { name: 'Fiche', exact: true }).click();
  await expect(page.locator('main')).toHaveAttribute('data-view', 'sheet');
  await page.reload();
  await expect(page.locator('main')).toHaveAttribute('data-view', 'sheet');
  await expect(counter).toContainText('1 / 3');
  await page.getByRole('button', { name: /Repos court/ }).click();
  const shortRest = page.getByRole('dialog', { name: /Repos court/ });
  const preview = shortRest.getByRole('listitem').filter({ hasText: 'Forme sauvage' });
  await expect(preview).toContainText('1 / 3');
  await expect(preview).toContainText('2 / 3');
  await shortRest.getByRole('button', { name: 'Confirmer le repos' }).click();
  await expect(counter).toContainText('2 / 3');
  await page.getByRole('button', { name: /Repos long/ }).click();
  await page.getByRole('dialog', { name: /Repos long/ }).getByRole('button', { name: 'Confirmer le repos' }).click();
  await expect(counter).toContainText('3 / 3');
  await expect(counter.getByRole('button', { name: 'Rendre un usage à Forme sauvage' })).toBeDisabled();
});
