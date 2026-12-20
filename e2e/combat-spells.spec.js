import {
  clickToolbarAction, expect, field, openApp, readActiveCharacter, rollNormally, SHEET_FIXTURE, test,
} from './fixtures.js';

test('opens the combat summary and returns to the editable sheet', async ({ page }) => {
  await openApp(page);
  await clickToolbarAction(page, 'Résumé');
  await expect(page.locator('main')).toHaveAttribute('data-view', 'combat-summary');
  await expect(page.getByRole('button', { name: 'Retour à la fiche' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Imprimer / PDF' })).toHaveCount(0);
  await expect(page.locator('.combat-summary').getByText('Kaela', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lancer Initiative ou choisir un mode', exact: true })).toHaveCount(0);
  await clickToolbarAction(page, 'Fiche');
  await expect(page.locator('main')).toHaveAttribute('data-view', 'sheet');
});

test('places attacks directly below skills in the combat summary', async ({ page }) => {
  await openApp(page);
  await clickToolbarAction(page, 'Résumé');

  const skills = page.locator('.summary-skill-card');
  const attacks = page.locator('.summary-skill-card + .summary-attacks');
  await expect(attacks.getByRole('heading', { name: 'Attaques' })).toBeVisible();

  const skillsBounds = await skills.boundingBox();
  const attacksBounds = await attacks.boundingBox();
  expect(attacksBounds.x).toBe(skillsBounds.x);
  expect(attacksBounds.y).toBeGreaterThanOrEqual(skillsBounds.y + skillsBounds.height);
});

test('shows three Markdown lines and opens full descriptions for class features, spells and weapons', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 740 });
  await page.addInitScript((sheet) => localStorage.setItem('perso_sheet', JSON.stringify(sheet)), {
    ...SHEET_FIXTURE,
    textarea_mode: 'edit',
    capacite1_description: '### Activation\n\n**Bonus**\n\nTroisième ligne\n\n- Détail de capacité',
    sort1_temps: '1 réaction',
    sort1_notes: '### Effet\n\n**Protection**\n\nTroisième ligne\n\n> Détail du sort',
    arme1_notes: '### Propriétés\n\n**Polyvalente**\n\nTroisième ligne\n\n- Détail de l’arme',
  });
  await openApp(page);
  await clickToolbarAction(page, 'Résumé');

  const counter = page.getByRole('group', { name: 'Usages · Second souffle' });
  await expect(counter.getByRole('button', { name: 'Utiliser Second souffle' })).toHaveText('−');
  await expect(counter.getByRole('button', { name: 'Rendre un usage à Second souffle' })).toHaveText('+');

  for (const [card, title, heading, emphasis, lastBlock, lastLine] of [
    ['.summary-features', 'Second souffle', 'Activation', 'Bonus', 'li', 'Détail de capacité'],
    ['.summary-spells', 'Bouclier', 'Effet', 'Protection', 'blockquote', 'Détail du sort'],
    ['.summary-attacks', 'Épée longue', 'Propriétés', 'Polyvalente', 'li', 'Détail de l’arme'],
  ]) {
    const preview = page.locator(`${card} .summary-description-preview`);
    const button = page.getByRole('button', { name: `Détails de ${title}` });
    await expect(preview.locator('h3')).toHaveText(heading);
    await expect(preview.locator('strong')).toHaveText(emphasis);
    const { height, lineHeight, scrollHeight, thirdLineBottom, clipBottom } = await preview.evaluate((element) => ({
      height: element.getBoundingClientRect().height,
      lineHeight: parseFloat(getComputedStyle(element).lineHeight),
      scrollHeight: element.scrollHeight,
      thirdLineBottom: element.querySelector('p:nth-of-type(2)').getBoundingClientRect().bottom,
      clipBottom: element.getBoundingClientRect().bottom,
    }));
    expect(height).toBeCloseTo(3 * lineHeight, 0);
    expect(scrollHeight).toBeGreaterThan(height);
    expect(thirdLineBottom).toBeLessThanOrEqual(clipBottom + 1);
    expect((await button.boundingBox()).x).toBeGreaterThan((await preview.boundingBox()).x);
    if (card === '.summary-features') {
      const detailsBounds = await button.boundingBox();
      const counterBounds = await counter.boundingBox();
      expect(counterBounds.y).toBeGreaterThanOrEqual(detailsBounds.y + detailsBounds.height);
      expect(counterBounds.x + counterBounds.width).toBeCloseTo(detailsBounds.x + detailsBounds.width, 0);
    }

    await button.click();
    const dialog = page.getByRole('dialog', { name: title });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: heading })).toBeVisible();
    await expect(dialog.locator(lastBlock)).toHaveText(lastLine);
    const help = dialog.getByRole('link', { name: `Rechercher « ${title} » sur AideDD` });
    const close = dialog.getByRole('button', { name: 'Fermer la fenêtre' });
    await expect(help).toBeVisible();
    await expect(help).toHaveAttribute('href', `https://www.aidedd.org/search/?${new URLSearchParams({ q: title })}`);
    await expect(help).toHaveAttribute('target', '_blank');
    await expect(close).toBeFocused();
    const titleBounds = await dialog.getByRole('heading', { name: title, exact: true }).boundingBox();
    const helpBounds = await help.boundingBox();
    expect(helpBounds.x - (titleBounds.x + titleBounds.width)).toBeCloseTo(8, 0);
    const bounds = await dialog.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(page.viewportSize().width + 1);
    if (isMobile) await close.click();
    else await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
  }
  await expect(page.locator('.summary-spells').getByText('1 réaction', { exact: true })).toBeVisible();
  await expect(page.locator('.summary-attacks').getByText('1d8 tranchant', { exact: true })).toBeVisible();
});

test('rolls initiative using Dexterity or the manual modifier on the sheet', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await page.evaluate(() => { Math.random = () => 0.5; });

  const roll = page.getByRole('button', { name: 'Lancer Initiative ou choisir un mode', exact: true });
  const result = page.locator('.dice-flash');
  await rollNormally(page, roll);
  await expect(result.locator('.dice-flight[data-sides="20"] canvas')).toBeVisible();
  await expect(result.locator('.dice-flash-total')).toHaveText('13');
  await expect(result.getByRole('status')).toHaveText('Initiative : 13');
  await expect(field(page, 'initiative')).toHaveValue('');
  await expect(result).toHaveCount(0);

  await field(page, 'initiative').fill('-3');
  await rollNormally(page, roll);
  await expect(result.getByRole('status')).toHaveText('Initiative : 8');
});

test('persists combat summary visibility and shows coin balances and appearance text', async ({ page }) => {
  await openApp(page);
  await field(page, 'po').fill('17');
  await page.getByRole('button', { name: "Ouvrir l'apparence du personnage" }).click();
  const description = 'Cape verte\nCicatrice au menton';
  await page.getByRole('dialog', { name: 'Apparence' }).getByRole('textbox').fill(description);
  await page.getByRole('button', { name: 'Fermer l’apparence' }).click();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(page.locator('main')).not.toHaveAttribute('data-toolbar-hidden', 'true');

  await clickToolbarAction(page, 'Résumé');
  const summary = page.locator('.combat-summary');
  const stats = summary.locator('.summary-stat-strip');
  const coins = summary.getByRole('heading', { name: 'Pièces', exact: true });
  const appearance = summary.getByRole('heading', { name: 'Apparence', exact: true });
  await expect(stats).toBeVisible();
  await expect(coins).toHaveCount(0);
  await expect(appearance).toHaveCount(0);

  await clickToolbarAction(page, 'Paramètres');
  const dialog = page.getByRole('dialog', { name: 'Paramètres de la fiche' });
  const layout = dialog.getByRole('region', { name: 'Disposition du résumé de combat' });
  const defaultCards = await summary.locator('.summary-card h3').allTextContents();
  expect(defaultCards).toHaveLength(7);
  for (const name of ['Statistiques de combat', ...defaultCards]) {
    await layout.getByRole('checkbox', { name, exact: true }).uncheck();
  }
  await layout.getByRole('checkbox', { name: 'Pièces', exact: true }).check();
  await layout.getByRole('checkbox', { name: 'Apparence', exact: true }).check();
  await dialog.getByRole('button', { name: 'Terminé' }).click();

  await page.reload();
  await expect(summary).toBeVisible();
  await expect(summary.locator('.summary-card h3')).toHaveText(['Apparence', 'Pièces']);
  await expect(stats).toHaveCount(0);
  await expect(coins.locator('..').getByText('17', { exact: true })).toBeVisible();
  const appearanceText = appearance.locator('..').locator('p');
  await expect(appearanceText).toBeVisible();
  expect(await appearanceText.textContent()).toBe(description);

  await clickToolbarAction(page, 'Paramètres');
  await layout.getByRole('checkbox', { name: 'Attaques', exact: true }).check();
  await layout.getByRole('checkbox', { name: 'Pièces', exact: true }).uncheck();
  await dialog.getByRole('button', { name: 'Terminé' }).click();
  await expect(summary.locator('.summary-card h3')).toHaveText(['Apparence', 'Attaques']);
});

test('changes weapon stats and updates attack and damage totals', async ({ page }) => {
  await openApp(page);

  await page.locator('#section-armes select.characteristic-select').selectOption('force');
  await page.locator('#section-armes').getByRole('checkbox', { name: 'Maîtrisé' }).check();
  await field(page, 'arme1_bonus').fill('1');
  await field(page, 'arme1_bonus_degats').fill('2');
  await field(page, 'arme1_degats_de').fill('1d10');
  await field(page, 'arme1_type_degats').fill('tranchant');

  const weapon = page.locator('#section-armes .weapon-total');
  await expect(weapon.filter({ hasText: 'Total attaque' })).toContainText('+7');
  await expect(weapon.filter({ hasText: 'Total dégâts' })).toContainText('1d10+5');
});

test('keeps weapon dice and type independent when editing a legacy weapon', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => {
    localStorage.removeItem('perso_characters');
    localStorage.setItem('perso_sheet', JSON.stringify({
      nom_personnage: 'Kaela',
      arme1_nom: 'Hache',
      arme1_degats: '1d12 tranchant',
    }));
  });
  await page.reload();

  const dice = field(page, 'arme1_degats_de');
  const type = field(page, 'arme1_type_degats');
  await expect(dice).toHaveValue('1d12');
  await expect(type).toHaveValue('tranchant');
  await dice.evaluate((input) => {
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  });
  await dice.pressSequentially(' + 4d4');
  await expect(dice).toHaveValue('1d12 + 4d4');
  await expect(type).toHaveValue('tranchant');

  await type.fill('');
  await type.pressSequentially('feu d6');
  await expect(type).toHaveValue('feu d6');
  await expect(dice).toHaveValue('1d12 + 4d4');
  const weapon = page.locator('.weapon-content').filter({ has: dice });
  await expect(weapon.locator('.weapon-damage-total strong')).toHaveText('1d12+4d4');
  await expect.poll(() => readActiveCharacter(page).then((data) => data.arme1_type_degats)).toBe('feu d6');

  await page.reload();
  await expect(dice).toHaveValue('1d12 + 4d4');
  await expect(type).toHaveValue('feu d6');
});

test('filters spells by name, level and flags', async ({ page }) => {
  await openApp(page);

  await page.locator('#section-sorts .spell-flags').getByRole('checkbox', { name: 'Rituel' }).check();
  await page.getByRole('button', { name: 'Ajouter un sort' }).click();
  await field(page, 'sort2_nom').fill('Trait de feu');
  await field(page, 'sort2_niveau').fill('0');

  const filters = page.getByRole('group', { name: 'Filtres de sorts' });
  await filters.getByLabel('Rechercher').fill('trait');
  await expect(field(page, 'sort2_nom')).toBeVisible();
  await expect(field(page, 'sort1_nom')).toHaveCount(0);

  await filters.getByLabel('Rechercher').fill('');
  await filters.getByLabel('Niveau').selectOption('cantrip');
  await expect(field(page, 'sort2_nom')).toBeVisible();
  await expect(field(page, 'sort1_nom')).toHaveCount(0);

  await filters.getByLabel('Niveau').selectOption('all');
  await filters.getByRole('checkbox', { name: 'Rituel' }).check();
  await expect(field(page, 'sort1_nom')).toBeVisible();
  await expect(field(page, 'sort2_nom')).toHaveCount(0);
});

test('saves and rolls spell expressions independently on the sheet and in combat', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);

  const rolls = page.locator('#section-sorts').getByRole('group', { name: 'Jets de dés' });
  const first = rolls.getByRole('textbox', { name: 'Expression du jet 1' });
  const second = rolls.getByRole('textbox', { name: 'Expression du jet 2' });
  const secondName = rolls.getByRole('textbox', { name: 'Nom du jet 2' });
  const addRoll = rolls.getByRole('button', { name: 'Ajouter un jet' });
  const removeFirst = rolls.getByRole('button', { name: 'Supprimer le jet 1' });
  await expect(first).toHaveCount(0);
  await addRoll.click();
  await first.fill('2d6+3');
  const firstButton = rolls.getByRole('button', { name: 'Lancer Bouclier · 2d6+3' });
  const [buttonLeft, inputLeft] = await Promise.all([
    firstButton.evaluate((element) => element.getBoundingClientRect().left),
    first.evaluate((element) => element.getBoundingClientRect().left),
  ]);
  expect(buttonLeft).toBeLessThan(inputLeft);
  await addRoll.click();
  await second.fill('21d6');
  await expect(second).toHaveAttribute('aria-invalid', 'true');
  await expect(rolls.getByRole('button', { name: 'Lancer Bouclier · 21d6' })).toBeDisabled();
  await second.fill('1d8');
  await secondName.fill('Protection renforcée');
  const [formulaBounds, nameBounds] = await Promise.all([second.boundingBox(), secondName.boundingBox()]);
  expect(formulaBounds.x + formulaBounds.width).toBeLessThan(nameBounds.x);
  expect(nameBounds.x + nameBounds.width).toBeLessThanOrEqual(page.viewportSize().width);

  await page.reload();
  await expect(first).toHaveValue('2d6+3');
  await expect(second).toHaveValue('1d8');
  await expect(secondName).toHaveValue('Protection renforcée');
  await page.evaluate(() => { Math.random = () => 0.5; });
  const weaponDieColor = await page.locator('.weapon-total .roll-button .die-icon').first()
    .evaluate((icon) => getComputedStyle(icon).color);
  const firstRoll = rolls.getByRole('button', { name: 'Lancer Bouclier · 2d6+3' });
  await expect(firstRoll.locator('.die-icon')).toHaveCSS('color', weaponDieColor);
  await firstRoll.click();
  await expect(page.locator('.dice-flash').getByRole('status')).toHaveText('Bouclier · 2d6+3 : 11');

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await clickToolbarAction(page, 'Résumé');
  const spellName = page.getByRole('button', { name: 'Bouclier', exact: true });
  const choice = page.getByRole('dialog', { name: 'Choisir un jet pour Bouclier' });
  const combatRoll = choice.getByRole('button', { name: 'Lancer Bouclier · Protection renforcée · 1d8' });
  await expect(choice).toBeHidden();
  await spellName.click();
  await expect(choice.getByRole('button', { name: 'Lancer Bouclier · 2d6+3' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(spellName).toBeFocused();
  await spellName.click();
  await expect(combatRoll.locator('.die-icon')).toHaveCSS('color', weaponDieColor);
  await expect(combatRoll.getByText('Protection renforcée', { exact: true })).toBeVisible();
  await expect(combatRoll.getByText('1d8', { exact: true })).toBeVisible();
  await combatRoll.click();
  await expect(choice).toBeHidden();
  await expect(page.locator('.dice-flash').getByRole('status')).toHaveText('Bouclier · Protection renforcée · 1d8 : 5');

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await clickToolbarAction(page, 'Fiche');
  await removeFirst.click();
  await expect(first).toHaveValue('1d8');
  await expect(rolls.getByRole('textbox', { name: 'Nom du jet 1' })).toHaveValue('Protection renforcée');
  await expect(second).toHaveCount(0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await clickToolbarAction(page, 'Résumé');
  await spellName.click();
  await expect(combatRoll).toBeVisible();
  await combatRoll.click();
  await expect(choice).toBeHidden();
  await expect(page.locator('.dice-flash').getByRole('status')).toHaveText('Bouclier · Protection renforcée · 1d8 : 5');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await clickToolbarAction(page, 'Fiche');
  await removeFirst.click();
  await expect(rolls.getByRole('textbox')).toHaveCount(0);
  await page.reload();
  await expect(rolls.getByRole('textbox')).toHaveCount(0);
  await addRoll.click();
  await expect(first).toBeVisible();
});

test('rolls custom weapon dice on the sheet and from weapon titles in combat', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);

  await field(page, 'capacite1').fill('Souffle ardent');
  await field(page, 'arme1_nom').fill('Arc runique');
  const featureRolls = page.locator('#section-capacites').getByRole('group', { name: 'Jets de dés' });
  const weaponRolls = page.locator('#section-armes').getByRole('group', { name: 'Jets de dés' });
  for (const [rolls, expression] of [[featureRolls, '1d6+2'], [weaponRolls, '1d4+1']]) {
    await rolls.getByRole('button', { name: 'Ajouter un jet' }).click();
    const input = rolls.getByRole('textbox', { name: 'Expression du jet 1' });
    await input.fill(expression);
    const button = rolls.getByRole('button', { name: new RegExp(expression.replace('+', '\\+')) });
    const positions = await Promise.all([
      button.evaluate((element) => element.getBoundingClientRect().left),
      input.evaluate((element) => element.getBoundingClientRect().left),
    ]);
    expect(positions[0]).toBeLessThan(positions[1]);
  }
  await weaponRolls.getByRole('textbox', { name: 'Nom du jet 1' }).fill('Étincelle');

  await page.reload();
  await expect(featureRolls.getByRole('textbox', { name: 'Expression du jet 1' })).toHaveValue('1d6+2');
  await expect(weaponRolls.getByRole('textbox', { name: 'Expression du jet 1' })).toHaveValue('1d4+1');
  await page.evaluate(() => { Math.random = () => 0.5; });
  const status = page.locator('.dice-flash').getByRole('status');
  await weaponRolls.getByRole('button', { name: 'Lancer Arc runique · Étincelle · 1d4+1', exact: true }).click();
  await expect(status).toHaveText('Arc runique · Étincelle · 1d4+1 : 4');
  await page.keyboard.press('Enter');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await clickToolbarAction(page, 'Résumé');

  const summary = page.locator('.combat-summary');
  await summary.getByRole('button', { name: 'Souffle ardent', exact: true }).click();
  await page.getByRole('dialog', { name: 'Choisir un jet pour Souffle ardent' })
    .getByRole('button', { name: 'Lancer Souffle ardent · 1d6+2' }).click();
  await expect(status).toHaveText('Souffle ardent · 1d6+2 : 6');
  await page.keyboard.press('Enter');
  await expect(summary.locator('.summary-attacks .die-icon')).toHaveCount(0);

  await summary.getByRole('button', { name: /Détails.*Arc runique/ }).click();
  const weaponDialog = page.getByRole('dialog', { name: 'Arc runique' });
  await expect(weaponDialog.getByRole('button', { name: 'Lancer Arc runique · Étincelle · 1d4+1' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(weaponDialog).toBeHidden();

  await summary.getByRole('button', { name: 'Arc runique', exact: true }).click();
  await expect(status).toHaveCount(0);
  const choice = page.getByRole('dialog', { name: 'Choisir un jet pour Arc runique' });
  const namedRoll = choice.getByRole('button', { name: 'Lancer Arc runique · Étincelle · 1d4+1' });
  await expect(namedRoll.getByText('Étincelle', { exact: true })).toBeVisible();
  await expect(namedRoll.getByText('1d4+1', { exact: true })).toBeVisible();
  await namedRoll.click();
  await expect(choice).toBeHidden();
  await expect(status).toHaveText('Arc runique · Étincelle · 1d4+1 : 4');
});

test('rolls saving throws and both weapon actions by clicking their labels in combat', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await clickToolbarAction(page, 'Résumé');
  await page.evaluate(() => { Math.random = () => 0.5; });

  const summary = page.locator('.combat-summary');
  const status = page.locator('.dice-flash').getByRole('status');
  await expect(summary.getByRole('button', { name: 'Épée longue', exact: true })).toHaveCount(0);
  await rollNormally(page, summary.getByText('Force', { exact: true }));
  await expect(status).toHaveText('Force · sauvegarde : 17');
  await rollNormally(page, summary.getByRole('button', { name: 'Lancer Épée longue · attaque ou choisir un mode' }).getByText('Attaque'));
  await expect(status).toHaveText('Épée longue · attaque : 11');
  await rollNormally(page, summary.getByRole('button', { name: 'Lancer les dégâts de Épée longue' }).getByText('Dégâts'));
  await expect(status).toHaveText('Épée longue · dégâts : 5');
});

test('chooses normal or critical weapon damage from the sheet and the combat summary', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  if (isMobile) await page.setViewportSize({ width: 320, height: 740 });
  await page.addInitScript((sheet) => localStorage.setItem('perso_sheet', JSON.stringify(sheet)), {
    ...SHEET_FIXTURE,
    arme1_degats_de: '2d6+d8+2',
    arme1_bonus_degats: '3',
  });
  await openApp(page);
  await page.evaluate(() => { Math.random = () => 0.5; });

  const name = 'Lancer les dégâts de Épée longue';
  const status = page.locator('.dice-flash').getByRole('status');
  const menu = page.getByRole('menu', { name: 'Choisir le mode pour Épée longue · dégâts', exact: true });
  const normal = menu.getByRole('menuitem', { name: 'Normal', exact: true });
  const critical = menu.getByRole('menuitem', { name: 'Critique', exact: true });

  for (const section of ['#section-armes', '.combat-summary']) {
    if (section === '.combat-summary') {
      if (isMobile) await page.setViewportSize({ width: 820, height: 900 });
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await clickToolbarAction(page, 'Résumé');
    }
    const damage = page.locator(section).getByRole('button', { name, exact: true });
    if (isMobile) {
      await damage.tap();
      await expect(menu.getByRole('menuitem')).toHaveText(['Normal', 'Critique']);
      await expect(status).toHaveCount(0);
      await normal.tap();
    } else {
      await damage.click();
    }
    await expect(status).toHaveText('Épée longue · dégâts : 18');
    await page.keyboard.press('Enter');
    await expect(status).toHaveCount(0);

    if (isMobile) await damage.tap();
    else await damage.click({ button: 'right' });
    await expect(menu.getByRole('menuitem')).toHaveText(['Normal', 'Critique']);
    await expect(status).toHaveCount(0);
    if (isMobile) await critical.tap();
    else await critical.click();
    await expect(status).toHaveText('Épée longue · dégâts critiques : 31');
    await page.keyboard.press('Enter');
    await expect(status).toHaveCount(0);
    await damage.press('ArrowDown');
    await expect(normal).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(damage).toBeFocused();
  }
});

test('spends an available slot of the chosen level without rolling dice', async ({ page }) => {
  await openApp(page);
  await field(page, 'sort1_niveau').fill('2');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await clickToolbarAction(page, 'Résumé');

  const openChoice = page.getByRole('button', { name: /Dépenser un emplacement pour Bouclier/ });
  const choice = page.getByRole('dialog', { name: 'Choisir un emplacement pour Bouclier' });
  await expect(openChoice).toContainText('5 dispo.');
  await openChoice.click();
  await expect(choice.getByRole('button', { name: /^Niveau 1/ })).toHaveCount(0);
  await choice.getByRole('button', { name: 'Niveau 3 · 2/2 disponibles' }).click();
  await expect(choice).toBeHidden();
  await expect(openChoice).toContainText('4 dispo.');
  await expect(page.locator('.dice-flash')).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: 'Emplacement de sort niveau 3, 1', exact: true })).toBeChecked();

  await page.reload();
  await expect(openChoice).toContainText('4 dispo.');
  await openChoice.click();
  await choice.getByRole('button', { name: 'Niveau 3 · 1/2 disponibles' }).click();
  await openChoice.click();
  await expect(choice.getByRole('button', { name: 'Niveau 3 · 0/2 disponibles' })).toBeDisabled();
});

test('manages spell slots with pact magic and overrides', async ({ page }) => {
  await openApp(page);

  await page.getByLabel('Nombre d’emplacements de sorts de niveau 1').fill('3');
  await expect(page.locator('.slot-row').first()).toContainText('Dépensés : 1/3');
  await page.getByRole('button', { name: 'Défaut' }).click();
  await expect(page.locator('.slot-row').first()).toContainText('Dépensés : 1/4');

  await page.getByRole('checkbox', { name: 'Utiliser la magie de pacte' }).check();
  await expect(page.locator('#section-emplacements_sorts')).toContainText('Magie de pacte');

  await page.getByRole('button', { name: /Dépenser un emplacement pour Bouclier/ }).click();
  const choice = page.getByRole('dialog', { name: 'Choisir un emplacement pour Bouclier' });
  await expect(choice.getByRole('button', { name: /^Niveau 2/ })).toHaveCount(0);
  await choice.getByRole('button', { name: 'Niveau 3 · 2/2 disponibles' }).click();
  await expect(page.locator('.slot-row').filter({ hasText: 'Niveau 3' }).first()).toContainText('Dépensés : 1/2');

  await page.getByRole('button', { name: /Repos court/ }).click();
  await page.getByRole('button', { name: 'Confirmer le repos' }).click();
  await expect(page.locator('.slot-row').filter({ hasText: 'Niveau 3' }).first()).toContainText('Dépensés : 0/2');
});
